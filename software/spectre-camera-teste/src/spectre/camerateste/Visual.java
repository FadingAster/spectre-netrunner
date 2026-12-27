package spectre.camerateste;

import android.content.Context;
import android.graphics.Canvas;
import android.graphics.ColorFilter;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.PixelFormat;
import android.graphics.Typeface;
import android.graphics.drawable.ColorDrawable;
import android.graphics.drawable.Drawable;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.LayerDrawable;
import android.graphics.drawable.StateListDrawable;
import android.text.InputType;
import android.text.TextUtils;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.accessibility.AccessibilityNodeInfo;
import android.view.inputmethod.EditorInfo;
import android.widget.EditText;
import android.widget.LinearLayout;
import android.widget.TextView;

/**
 * As peças da tela do app, com o mesmo visual da tela da estação (pc/tela.css): âmbar sobre quase preto, linhas finas e
 * cantos cortados. O que avisa é o preenchimento: âmbar cheio é atenção, vermelho cheio é grave. Nada se mexe sozinho,
 * porque o processador é do vídeo.
 */
final class Visual {
    static final int AMBAR = 0xfff4b122, TINTA = 0xff140e00, OSSO = 0xffd8d2c2, FRACO = 0xffa39c8b, FUNDO = 0xff080908, CHAO = 0xff0c0d0c,
            PLACA = 0xff13140f, FIO = 0xff3a382f, GRAVE = 0xffe8283c, TECLA = 0xff24251f, BORDA = 0xff4a4738, CONTORNO = 0xff5a4a20, APAGADO = 0xff7d7768;

    private final Context c;
    private final float densidade;
    /** A letra estreita do próprio Android, a mais perto da usada na estação. */
    private final Typeface letra = Typeface.create("sans-serif-condensed", Typeface.NORMAL);

    Visual(Context c) { this.c = c; densidade = c.getResources().getDisplayMetrics().density; }

    int dp(float v) { return Math.round(v * densidade); }

    TextView texto(String s, float tamanho, int cor) {
        TextView t = new TextView(c);
        t.setText(s);
        vestir(t, tamanho, cor);
        return t;
    }

    private void vestir(TextView t, float tamanho, int cor) {
        t.setTypeface(letra);
        t.setTextSize(tamanho);
        t.setTextColor(cor);
        t.setFontFeatureSettings("tnum"); // os números não dançam ao mudar
    }

    LinearLayout fila(View... v) { return junta(LinearLayout.HORIZONTAL, v); }
    LinearLayout coluna(View... v) { return junta(LinearLayout.VERTICAL, v); }
    private LinearLayout junta(int para, View... v) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(para);
        for (View x : v) l.addView(x);
        return l;
    }

    /** Tamanho e folga de uma peça dentro de uma fila ou coluna. Zero em `largura` ou `altura` com peso divide a sobra. */
    static <V extends View> V em(V v, int largura, int altura, float peso, int esq, int cima, int dir, int baixo) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(largura, altura, peso);
        p.setMargins(esq, cima, dir, baixo);
        v.setLayoutParams(p);
        return v;
    }

    /** Caixa com contorno fino, dois cantos cortados e os outros dois marcados em âmbar. */
    LinearLayout modulo(View... v) {
        LinearLayout l = coluna(v);
        l.setBackground(new Contorno());
        l.setPadding(dp(14), dp(12), dp(14), dp(12));
        return l;
    }

    private final class Contorno extends Drawable {
        private final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        private final Path fino = new Path(), forte = new Path();
        @Override protected void onBoundsChange(android.graphics.Rect r) {
            float m = dp(1), k = dp(14), t = dp(26), e = r.left + m, a = r.top + m, d = r.right - m, b = r.bottom - m;
            fino.reset();
            fino.moveTo(e + k, a); fino.lineTo(d, a); fino.lineTo(d, b - k); fino.lineTo(d - k, b); fino.lineTo(e, b); fino.lineTo(e, a + k); fino.close();
            forte.reset();
            forte.moveTo(e, a + k + t); forte.lineTo(e, a + k); forte.lineTo(e + k, a); forte.lineTo(e + k + t, a);
            forte.moveTo(d, b - k - t); forte.lineTo(d, b - k); forte.lineTo(d - k, b); forte.lineTo(d - k - t, b);
        }
        @Override public void draw(Canvas q) {
            p.setStyle(Paint.Style.FILL); p.setColor(CHAO);
            q.drawPath(fino, p);
            p.setStyle(Paint.Style.STROKE); p.setStrokeWidth(dp(1)); p.setColor(CONTORNO);
            q.drawPath(fino, p);
            p.setStrokeWidth(dp(2)); p.setColor(AMBAR);
            q.drawPath(forte, p);
        }
        @Override public void setAlpha(int a) { }
        @Override public void setColorFilter(ColorFilter f) { }
        @Override public int getOpacity() { return PixelFormat.TRANSLUCENT; }
    }

    private static Drawable placa(int cor, int borda, int linha) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(cor);
        if (linha > 0) g.setStroke(linha, borda);
        return g;
    }

    private Drawable estados(int cor, int borda, int apertada) {
        StateListDrawable s = new StateListDrawable();
        s.addState(new int[]{android.R.attr.state_pressed}, placa(apertada, borda, dp(1)));
        s.addState(new int[]{android.R.attr.state_focused}, placa(cor, 0xffffffff, dp(2)));
        s.addState(new int[]{}, placa(cor, borda, dp(1)));
        return s;
    }

    /** Botão com um nome e, embaixo, uma explicação curta. */
    final class Tecla extends LinearLayout {
        private final TextView nome, nota;
        private Boolean cheia;
        Tecla(String n, String explica) {
            super(c);
            setOrientation(VERTICAL);
            setGravity(Gravity.CENTER);
            setPadding(dp(12), dp(4), dp(12), dp(5));
            setMinimumHeight(dp(48));
            setClickable(true);
            setFocusable(true);
            nome = texto(n, 17, OSSO);
            nota = texto("", 13, AMBAR);
            for (TextView t : new TextView[]{nome, nota}) { t.setGravity(Gravity.CENTER); t.setSingleLine(true); t.setEllipsize(TextUtils.TruncateAt.END); addView(t, -2, -2); } // largura do texto: a tecla acompanha quando ele muda
            escrever(n, explica);
            encher(false);
        }
        void escrever(String n, String explica) {
            por(nome, n);
            por(nota, explica);
            nota.setVisibility(explica.isEmpty() ? GONE : VISIBLE);
            setContentDescription(explica.isEmpty() ? n : n + ", " + explica);
        }
        /** Para a faixa do alto. */
        void pequena() {
            setMinimumHeight(0);
            setPadding(dp(12), 0, dp(12), 0);
            nome.setTextSize(15);
        }
        void encher(boolean sim) {
            if (cheia != null && cheia == sim) return;
            cheia = sim;
            setBackground(sim ? estados(AMBAR, AMBAR, 0xffffc64a) : estados(TECLA, BORDA, 0xff33342a));
            pintar();
        }
        private void pintar() {
            boolean s = cheia != null && cheia;
            nome.setTextColor(!isEnabled() ? APAGADO : s ? TINTA : OSSO);
            nota.setTextColor(!isEnabled() ? APAGADO : s ? 0xff3a2700 : AMBAR);
        }
        @Override public void setEnabled(boolean sim) {
            super.setEnabled(sim);
            pintar();
        }
        @Override public CharSequence getAccessibilityClassName() { return "android.widget.Button"; }
    }

    /** Uma opção entre poucas, todas à vista. */
    final class Escolha extends LinearLayout {
        private final String[] valores;
        private int marcada = -1;
        Escolha(String[] valores, String[] nomes, String inicial) {
            super(c);
            this.valores = valores;
            for (int i = 0; i < valores.length; i++) {
                final int k = i;
                TextView t = texto(nomes[i], 15, OSSO);
                t.setGravity(Gravity.CENTER);
                t.setSingleLine(true);
                t.setFocusable(true);
                t.setOnClickListener(v -> marcar(k));
                t.setAccessibilityDelegate(new View.AccessibilityDelegate() {
                    @Override public void onInitializeAccessibilityNodeInfo(View v, AccessibilityNodeInfo n) {
                        super.onInitializeAccessibilityNodeInfo(v, n);
                        n.setClassName("android.widget.RadioButton");
                        n.setCheckable(true);
                        n.setChecked(k == marcada);
                    }
                });
                addView(em(t, 0, dp(40), 1, i == 0 ? 0 : dp(3), 0, 0, 0));
            }
            marcar(inicial);
        }
        void marcar(String valor) { for (int i = 0; i < valores.length; i++) if (valores[i].equals(valor)) marcar(i); }
        private void marcar(int k) {
            if (k == marcada) return;
            marcada = k;
            for (int i = 0; i < valores.length; i++) {
                TextView t = (TextView) getChildAt(i);
                t.setBackground(i == k ? estados(AMBAR, AMBAR, 0xffffc64a) : estados(TECLA, TECLA, 0xff33342a));
                t.setTextColor(i == k ? TINTA : 0xffbdb6a5);
            }
        }
        String valor() { return valores[marcada]; }
        @Override public void setEnabled(boolean sim) {
            super.setEnabled(sim);
            for (int i = 0; i < getChildCount(); i++) getChildAt(i).setEnabled(sim);
        }
    }

    EditText campo(String valor, String dica, int tipo) {
        EditText e = new EditText(c);
        vestir(e, 16, OSSO);
        e.setText(valor);
        e.setHint(dica);
        e.setHintTextColor(APAGADO);
        e.setInputType(tipo);
        e.setTypeface(letra); // o tipo "senha visível" troca a letra
        e.setSingleLine(true);
        // Deitado, o teclado cobriria tudo com uma tela branca própria.
        e.setImeOptions(EditorInfo.IME_ACTION_DONE | EditorInfo.IME_FLAG_NO_EXTRACT_UI | EditorInfo.IME_FLAG_NO_FULLSCREEN);
        StateListDrawable s = new StateListDrawable();
        s.addState(new int[]{android.R.attr.state_focused}, placa(PLACA, AMBAR, dp(1)));
        s.addState(new int[]{}, placa(PLACA, FIO, dp(1)));
        e.setBackground(s);
        e.setPadding(dp(10), 0, dp(10), 0);
        return e;
    }

    /** Letras sem corretor: "radio", "ltr". Só o NO_SUGGESTIONS não bastou no Gboard. */
    static final int SEM_CORRETOR = InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS | InputType.TYPE_TEXT_VARIATION_VISIBLE_PASSWORD;

    /** O nome em cima e a peça embaixo. */
    LinearLayout rotulo(String nome, View v) {
        TextView t = texto(nome, 13, FRACO);
        if (v instanceof EditText) { v.setId(View.generateViewId()); t.setLabelFor(v.getId()); }
        return coluna(em(t, -1, -2, 0, 0, 0, 0, dp(3)), em(v, -1, dp(40), 0, 0, 0, 0, 0));
    }

    /** Nome à esquerda, valor à direita e, se pedir, uma barra embaixo. Só redesenha o que mudou. */
    final class Linha extends LinearLayout {
        private final TextView nome, valor;
        private final Barra barra;
        private int nivel = -1;
        Linha(String n, boolean comBarra) {
            super(c);
            setOrientation(VERTICAL);
            setPadding(dp(6), dp(3), dp(6), dp(3));
            nome = texto(n, 15, FRACO);
            valor = texto("—", 17, OSSO);
            for (TextView t : new TextView[]{nome, valor}) { t.setSingleLine(true); t.setEllipsize(TextUtils.TruncateAt.END); }
            valor.setGravity(Gravity.END);
            LinearLayout f = fila(em(nome, -2, -2, 0, 0, 0, dp(10), 0), em(valor, 0, -2, 1, 0, 0, 0, 0));
            f.setBaselineAligned(true);
            addView(f);
            barra = comBarra ? new Barra() : null;
            if (comBarra) addView(em(barra, -1, dp(5), 0, 0, dp(2), 0, dp(2)));
            mostrar(new Resumo.Linha("—", Resumo.BOM));
        }
        void mostrar(Resumo.Linha l) {
            por(valor, l.texto);
            if (barra != null) barra.por(l.barra, l.nivel);
            if (l.nivel == nivel) return;
            nivel = l.nivel;
            setBackground(new ColorDrawable(nivel == Resumo.PIOR ? GRAVE : nivel == Resumo.RUIM ? AMBAR : 0));
            valor.setTextColor(sobre(OSSO));
            nome.setTextColor(sobre(FRACO));
        }
        private int sobre(int cor) { return nivel == Resumo.PIOR ? 0xffffffff : nivel == Resumo.RUIM ? TINTA : cor; }
    }

    private final class Barra extends View {
        private final Paint p = new Paint();
        private double cheia = -1;
        private int nivel;
        Barra() { super(c); }
        void por(double q, int n) {
            if (Math.abs(q - cheia) < 0.005 && n == nivel) return;
            cheia = q; nivel = n;
            invalidate();
        }
        @Override protected void onDraw(Canvas q) {
            int passo = dp(7), largo = dp(5);
            for (int x = 0; x < getWidth(); x += passo) {
                p.setColor(x < cheia * getWidth() ? nivel == Resumo.PIOR ? 0xffffffff : nivel == Resumo.RUIM ? TINTA : AMBAR : nivel == Resumo.BOM ? 0xff34322a : 0x33000000);
                q.drawRect(x, 0, Math.min(getWidth(), x + largo), getHeight(), p);
            }
        }
    }

    /** Aba da faixa do alto. */
    TextView aba(String nome, View.OnClickListener ao) {
        TextView t = texto(nome, 16, FRACO);
        t.setGravity(Gravity.CENTER);
        t.setPadding(dp(20), 0, dp(20), 0);
        t.setFocusable(true);
        t.setOnClickListener(ao);
        return t;
    }

    void marcarAba(TextView t, boolean sim) {
        t.setSelected(sim);
        t.setTextColor(sim ? OSSO : FRACO);
        LayerDrawable l = new LayerDrawable(new Drawable[]{new ColorDrawable(sim ? AMBAR : 0)});
        l.setLayerGravity(0, Gravity.BOTTOM | Gravity.FILL_HORIZONTAL);
        l.setLayerHeight(0, dp(2));
        t.setBackground(l);
    }

    View risco() {
        View v = new View(c);
        v.setBackgroundColor(FIO);
        return v;
    }

    private static void por(TextView t, String s) { if (!TextUtils.equals(t.getText(), s)) t.setText(s); }

    /** Com o vídeo no ar, mexer nos campos não muda nada: ficam apagados. */
    static void travar(ViewGroup g, boolean sim) {
        for (int i = 0; i < g.getChildCount(); i++) {
            View v = g.getChildAt(i);
            if (v instanceof EditText || v instanceof Escolha) v.setEnabled(!sim);
            else if (v instanceof ViewGroup) travar((ViewGroup) v, sim);
        }
    }
}
