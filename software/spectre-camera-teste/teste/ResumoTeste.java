package spectre.camerateste;

import java.util.LinkedHashMap;
import java.util.Map;

/** O que a tela do app mostra (Resumo.java). */
public class ResumoTeste {
    static int falhas;
    static void conferir(String o, Object veio, Object quer) {
        boolean ok = String.valueOf(veio).equals(String.valueOf(quer));
        System.out.println((ok ? "ok      " : "FALHOU  ") + o + ": " + veio + (ok ? "" : " (esperado: " + quer + ")"));
        if (!ok) falhas++;
    }
    static Map<String, String> m(String s) {
        Map<String, String> m = new LinkedHashMap<>();
        for (String x : s.trim().split("\\s+")) if (x.contains("=")) m.put(x.substring(0, x.indexOf('=')), x.substring(x.indexOf('=') + 1));
        return m;
    }

    public static void main(String[] a) {
        String no = "piloto=1 fps=60 formato=h265";
        conferir("vídeo: ninguém começou", Resumo.video(false, -1, 1, -1, m("")), "parado");
        conferir("vídeo: câmera abrindo", Resumo.video(true, -1, 1, -1, m(no)), "abrindo");
        conferir("vídeo: não abriu e está tentando de novo", Resumo.video(true, -1, 3, -1, m(no)), "não abre, tentativa 3 [ruim]");
        conferir("vídeo: voltou depois de tentar", Resumo.video(true, 40, 3, -1, m(no)), "60 fps, H.265");
        conferir("vídeo: saindo imagem", Resumo.video(true, 40, 1, -1, m(no)), "60 fps, H.265");
        conferir("vídeo: mudou de quadros", Resumo.video(true, 40, 1, -1, m("piloto=1 fps=120 formato=h264")), "120 fps, H.264");
        conferir("vídeo: sai o que foi pedido, com a folga normal", Resumo.video(true, 40, 1, 57.6, m(no)), "60 fps, H.265");
        conferir("vídeo: sai bem menos do que foi pedido, e a tela diz", Resumo.video(true, 40, 1, 7.8, m(no)), "8 de 60 fps [ruim]");
        conferir("vídeo: dois segundos sem quadro é aviso", Resumo.video(true, 2500, 1, -1, m(no)), "sem imagem [ruim]");
        conferir("vídeo: a estação pediu outra coisa", Resumo.video(true, 2500, 1, -1, m(no + " trocando=1")), "trocando");
        conferir("vídeo: a estação mandou parar", Resumo.video(true, 9000, 1, -1, m("piloto=0 fps=60 formato=h265")), "parado pela estação");

        conferir("notebook: sem vídeo não há conversa", Resumo.notebook(false, -1), "—");
        conferir("notebook: nunca respondeu", Resumo.notebook(true, -1), "ainda não respondeu");
        conferir("notebook: respondeu agora", Resumo.notebook(true, 300), "respondendo");
        conferir("notebook: calou há 12 s (não é aviso: sem LTR ele só fala quando comanda)", Resumo.notebook(true, 12_400), "calado há 12 s");
        conferir("notebook: calou há 3 min", Resumo.notebook(true, 185_000), "calado há 3 min");

        conferir("filmagem: parada", Resumo.filmagem(m("gravar=0")), "parada");
        conferir("filmagem: sem estado ainda", Resumo.filmagem(m("")), "parada");
        conferir("filmagem: gravando", Resumo.filmagem(m("gravar=1 seg=83 video=2160p60")), "gravando 01:23");
        conferir("filmagem: mais de uma hora, como na estação", Resumo.filmagem(m("gravar=1 seg=3700")), "gravando 1:01:40");
        conferir("filmagem: abrindo a câmera não é defeito", Resumo.filmagem(m("gravar=1 falha=abrindo")), "abrindo");
        conferir("filmagem: não diz gravando se nada vai para o arquivo", Resumo.filmagem(m("gravar=1 seg=83 falha=sem_quadros")), "falhou: sem quadros [pior]");
        conferir("filmagem: o pedido não deu certo", Resumo.filmagem(m("gravar=0 erro=sem_camera_de_filmar")), "falhou: sem câmera de filmar [pior]");
        conferir("filmagem: erro interno do Android vira frase; o texto dele fica no registro", Resumo.filmagem(m("gravar=0 erro=CAMERA_DISCONNECTED_2_:_validateConnectLocked:1296")), "a câmera não abriu [pior]");
        conferir("filmagem: parou pelo calor", Resumo.filmagem(m("gravar=1 falha=calor calor=filme_menor,filme_parado")), "parada pelo calor [ruim]");

        conferir("calor: normal", Resumo.calor(m("termico=0 bat_c=31.4")), "31 °C");
        conferir("calor: barra até 50 °C", Resumo.calor(m("termico=0 bat_c=25.0")).barra, "0.5");
        conferir("calor: barra não passa do fim", Resumo.calor(m("termico=0 bat_c=61.0")).barra, "1.0");
        conferir("calor: esquentando", Resumo.calor(m("termico=2 bat_c=41.2")), "41 °C [ruim]");
        conferir("calor: já reduziu a qualidade", Resumo.calor(m("termico=1 calor=filme_menor bat_c=39.0")), "39 °C [ruim]");
        conferir("calor: vai desligar", Resumo.calor(m("termico=5 bat_c=52.0")), "52 °C [pior]");
        conferir("calor: sem leitura", Resumo.calor(m("termico=x")), "—");

        conferir("espaço: sobra", Resumo.espaco(m("livre_gb=118.7")), "118 GB");
        conferir("espaço: pouco, igual ao limite da estação", Resumo.espaco(m("livre_gb=4.6")), "4,6 GB [ruim]");
        conferir("espaço: sem leitura", Resumo.espaco(m("")), "—");

        conferir("destino: vazio", Resumo.destino("  "), "falta o endereço");
        conferir("destino: endereço de rede", Resumo.destino("198.51.100.7"), "pelo Wi-Fi");
        conferir("destino: ar simulado não transmite", Resumo.destino("wfb:198.51.100.7:4"), "pelo Wi-Fi, ar simulado");
        conferir("destino: rádio transmite, e a tela diz", Resumo.destino("radio:161:3"), "pelo rádio: TRANSMITE");
        conferir("destino: só o rádio é aviso", Resumo.transmite("radio") + " " + Resumo.transmite("wfb:x") + " " + Resumo.transmite("198.51.100.7"), "true false false");

        conferir("quadros guardados que o vídeo não aceita viram 60", Resumo.fps("240") + " " + Resumo.fps("") + " " + Resumo.fps("120") + " " + Resumo.fps("30"), "60 60 120 30");

        conferir("registro: curto fica igual", Resumo.cortar("um\ndois\n", 100), "um\ndois\n");
        conferir("registro: corta o começo numa linha inteira", Resumo.cortar("primeira\nsegunda\nterceira\n", 20), "segunda\nterceira\n");
        conferir("registro: uma linha só, enorme, também é cortada", Resumo.cortar("abcdefghij", 4), "ghij");
        System.out.println(falhas == 0 ? "resumo da tela: APROVADO" : "resumo da tela: REPROVADO");
        System.exit(falhas == 0 ? 0 : 1);
    }
}
