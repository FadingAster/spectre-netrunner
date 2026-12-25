package spectre.camerateste;

/**
 * Onde travar o foco da câmera de filmar. No voo quase tudo está longe, e o foco automático pode embaçar a imagem procurando.
 * A unidade é a do Android, dioptria: 1 / distância em metros. 0 é o infinito.
 */
final class Foco {
    private Foco() { }

    /**
     * @param manual     a câmera aceita controle manual (MANUAL_SENSOR)
     * @param minimo     LENS_INFO_MINIMUM_FOCUS_DISTANCE: o mais perto que a lente foca; 0 = foco fixo de fábrica
     * @param hiperfocal LENS_INFO_HYPERFOCAL_DISTANCE: focando aqui, fica nítido da metade dessa distância até o fundo (ou null)
     * @param pedido     dioptrias escolhidas à mão; NaN = decidir sozinho; negativo = deixar automático
     * @return dioptrias, ou NaN para não mexer no foco
     */
    static float escolher(boolean manual, Float minimo, Float hiperfocal, float pedido) {
        if (!manual || minimo == null || !(minimo > 0) || pedido < 0) return Float.NaN;
        float d = !Float.isNaN(pedido) ? pedido : hiperfocal == null ? 0f : hiperfocal;
        return Math.min(minimo, Math.max(0f, d));
    }

    /** O foco que a câmera informou num quadro, em metros ("inf" = infinito), ou null se ela não informa. */
    static String lente(Float dioptrias) {
        return dioptrias == null ? null : dioptrias <= 0 ? "inf" : String.format(java.util.Locale.US, "%.1f", 1 / dioptrias);
    }
}
