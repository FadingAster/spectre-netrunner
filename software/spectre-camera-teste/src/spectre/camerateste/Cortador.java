package spectre.camerateste;

import android.graphics.SurfaceTexture;
import android.opengl.EGL14;
import android.opengl.EGLConfig;
import android.opengl.EGLContext;
import android.opengl.EGLDisplay;
import android.opengl.EGLExt;
import android.opengl.EGLSurface;
import android.opengl.GLES11Ext;
import android.opengl.GLES20;
import android.os.Handler;
import android.os.HandlerThread;
import android.os.Process;
import android.view.Surface;

import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.FloatBuffer;
import java.util.concurrent.CountDownLatch;

/**
 * Corta cada quadro da câmera em faixas horizontais, na placa de vídeo, e entrega cada uma ao seu compressor.
 * A de cima vai primeiro, para começar a ser comprimida enquanto as outras são desenhadas.
 * A câmera escreve numa textura; não há cópia pelo processador principal. Só roda no aparelho: os testes do PC
 * cobrem as contas do recorte (Faixas.recorte), não este desenho.
 */
class Cortador {

    interface Log { void L(String s); }

    private static final int EGL_RECORDABLE_ANDROID = 0x3142;
    private static final String VERTICES = "attribute vec2 pos; attribute vec2 tex; varying highp vec2 v;\n"
            + "void main() { gl_Position = vec4(pos, 0.0, 1.0); v = tex; }";
    private static final String PONTOS = "#extension GL_OES_EGL_image_external : require\n"
            + "precision mediump float; varying highp vec2 v; uniform samplerExternalOES s;\n"
            + "void main() { gl_FragColor = texture2D(s, v); }";

    private final int largura;
    private final int[] alturas;
    private final Surface[] saidas;
    private final Log log;
    private final HandlerThread linha = new HandlerThread("cortador", Process.THREAD_PRIORITY_URGENT_DISPLAY);
    private final Handler h;

    private EGLDisplay tela = EGL14.EGL_NO_DISPLAY;
    private EGLContext ctx = EGL14.EGL_NO_CONTEXT;
    private EGLSurface[] alvos;
    private FloatBuffer[] cantos;
    private int programa, aPos, aTex;
    private SurfaceTexture textura;
    private Surface entrada;
    private boolean parado, avisouErro;

    // tempo do corte visto pelo processador principal (a placa de vídeo termina depois)
    private long somaNs, piorNs;
    private int cortes;

    Cortador(int largura, int[] alturas, Surface[] saidas, Log log) throws Exception {
        this.largura = largura;
        this.alturas = alturas;
        this.saidas = saidas;
        this.log = log;
        linha.start();
        h = new Handler(linha.getLooper());
        final Exception[] erro = new Exception[1];
        final CountDownLatch pronto = new CountDownLatch(1);
        h.post(() -> {
            try { preparar(); } catch (Exception e) { erro[0] = e; } finally { pronto.countDown(); }
        });
        pronto.await();
        if (erro[0] != null) { parar(); throw erro[0]; }
    }

    /** Onde a câmera escreve. */
    Surface entrada() { return entrada; }

    private void preparar() throws Exception {
        tela = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY);
        int[] v = new int[2];
        if (!EGL14.eglInitialize(tela, v, 0, v, 1)) throw new Exception("EGL não iniciou");
        int[] pedido = {EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8,
                EGL14.EGL_RENDERABLE_TYPE, EGL14.EGL_OPENGL_ES2_BIT, EGL_RECORDABLE_ANDROID, 1, EGL14.EGL_NONE};
        EGLConfig[] cfg = new EGLConfig[1];
        int[] n = new int[1];
        if (!EGL14.eglChooseConfig(tela, pedido, 0, cfg, 0, 1, n, 0) || n[0] == 0) throw new Exception("sem modo EGL para o compressor");
        ctx = EGL14.eglCreateContext(tela, cfg[0], EGL14.EGL_NO_CONTEXT, new int[]{EGL14.EGL_CONTEXT_CLIENT_VERSION, 2, EGL14.EGL_NONE}, 0);
        if (ctx == EGL14.EGL_NO_CONTEXT) throw new Exception("EGL sem contexto");
        alvos = new EGLSurface[saidas.length];
        cantos = new FloatBuffer[saidas.length];
        for (int i = 0; i < saidas.length; i++) {
            alvos[i] = EGL14.eglCreateWindowSurface(tela, cfg[0], saidas[i], new int[]{EGL14.EGL_NONE}, 0);
            if (alvos[i] == null || alvos[i] == EGL14.EGL_NO_SURFACE) throw new Exception("EGL não abriu a faixa " + i);
            float[] r = Faixas.recorte(alturas, i);
            float[] c = {-1, -1, 0, r[0], 1, -1, 1, r[0], -1, 1, 0, r[1], 1, 1, 1, r[1]}; // x, y, textura x, textura y
            cantos[i] = ByteBuffer.allocateDirect(c.length * 4).order(ByteOrder.nativeOrder()).asFloatBuffer();
            cantos[i].put(c);
        }
        usar(0);
        programa = GLES20.glCreateProgram();
        GLES20.glAttachShader(programa, compilar(GLES20.GL_VERTEX_SHADER, VERTICES));
        GLES20.glAttachShader(programa, compilar(GLES20.GL_FRAGMENT_SHADER, PONTOS));
        GLES20.glLinkProgram(programa);
        GLES20.glGetProgramiv(programa, GLES20.GL_LINK_STATUS, v, 0);
        if (v[0] == 0) throw new Exception("programa de corte: " + GLES20.glGetProgramInfoLog(programa));
        aPos = GLES20.glGetAttribLocation(programa, "pos");
        aTex = GLES20.glGetAttribLocation(programa, "tex");
        GLES20.glGenTextures(1, v, 0);
        GLES20.glBindTexture(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, v[0]);
        for (int p : new int[]{GLES20.GL_TEXTURE_MIN_FILTER, GLES20.GL_TEXTURE_MAG_FILTER})
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, p, GLES20.GL_LINEAR);
        for (int p : new int[]{GLES20.GL_TEXTURE_WRAP_S, GLES20.GL_TEXTURE_WRAP_T})
            GLES20.glTexParameteri(GLES11Ext.GL_TEXTURE_EXTERNAL_OES, p, GLES20.GL_CLAMP_TO_EDGE);
        textura = new SurfaceTexture(v[0]);
        int altura = 0;
        for (int a : alturas) altura += a;
        textura.setDefaultBufferSize(largura, altura);
        textura.setOnFrameAvailableListener(t -> cortar(), h);
        entrada = new Surface(textura);
    }

    private static int compilar(int tipo, String fonte) throws Exception {
        int s = GLES20.glCreateShader(tipo);
        GLES20.glShaderSource(s, fonte);
        GLES20.glCompileShader(s);
        int[] ok = new int[1];
        GLES20.glGetShaderiv(s, GLES20.GL_COMPILE_STATUS, ok, 0);
        if (ok[0] == 0) throw new Exception("corte não compilou: " + GLES20.glGetShaderInfoLog(s));
        return s;
    }

    private void usar(int i) throws Exception {
        if (!EGL14.eglMakeCurrent(tela, alvos[i], alvos[i], ctx)) throw new Exception("EGL recusou a faixa " + i);
    }

    private void cortar() {
        if (parado) return;
        long t0 = System.nanoTime();
        try {
            textura.updateTexImage();
            long quando = textura.getTimestamp(); // o mesmo horário em todas as faixas: é ele que as junta depois
            for (int i = 0; i < alvos.length; i++) {
                usar(i);
                GLES20.glViewport(0, 0, largura, alturas[i]);
                GLES20.glUseProgram(programa);
                cantos[i].position(0);
                GLES20.glVertexAttribPointer(aPos, 2, GLES20.GL_FLOAT, false, 16, cantos[i]);
                GLES20.glEnableVertexAttribArray(aPos);
                cantos[i].position(2);
                GLES20.glVertexAttribPointer(aTex, 2, GLES20.GL_FLOAT, false, 16, cantos[i]);
                GLES20.glEnableVertexAttribArray(aTex);
                GLES20.glDrawArrays(GLES20.GL_TRIANGLE_STRIP, 0, 4);
                EGLExt.eglPresentationTimeANDROID(tela, alvos[i], quando);
                if (!EGL14.eglSwapBuffers(tela, alvos[i])) throw new Exception("faixa " + i + " não foi entregue ao compressor");
            }
        } catch (Exception e) {
            if (!avisouErro) { avisouErro = true; log.L("corte: " + e.getMessage()); }
        }
        long ns = System.nanoTime() - t0;
        synchronized (this) { somaNs += ns; piorNs = Math.max(piorNs, ns); cortes++; }
    }

    /** Tempo médio e pior do corte desde a última chamada. */
    synchronized String texto() {
        String s = cortes == 0 ? "corte ?" : String.format(java.util.Locale.US, "corte %.2f ms (pior %.2f)", somaNs / 1e6 / cortes, piorNs / 1e6);
        somaNs = 0; piorNs = 0; cortes = 0;
        return s;
    }

    void parar() {
        CountDownLatch fim = new CountDownLatch(1);
        h.post(() -> {
            parado = true;
            if (entrada != null) entrada.release();
            if (textura != null) textura.release();
            if (tela != EGL14.EGL_NO_DISPLAY) {
                EGL14.eglMakeCurrent(tela, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT);
                if (alvos != null) for (EGLSurface a : alvos) if (a != null && a != EGL14.EGL_NO_SURFACE) EGL14.eglDestroySurface(tela, a);
                if (ctx != EGL14.EGL_NO_CONTEXT) EGL14.eglDestroyContext(tela, ctx);
                EGL14.eglReleaseThread();
            }
            fim.countDown();
        });
        try { fim.await(2, java.util.concurrent.TimeUnit.SECONDS); } catch (InterruptedException ignored) { }
        linha.quitSafely();
    }
}
