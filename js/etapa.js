"use strict";

class Etapa {

    #xml;
    #datos;

    constructor() {
        this.#xml = "";
        this.#datos = null;
        $("#archivoXML").on("change", this.cargarArchivo.bind(this));
    }

    // ---------- Lectura del archivo (API File) ----------

    cargarArchivo() {
        $("#errorArchivo").remove();
        const archivo = $("#archivoXML").prop("files")[0];
        if (archivo === undefined) {
            return;
        }
        if (!archivo.name.toLowerCase().endsWith(".xml")) {
            this.#mostrarError("El archivo seleccionado no es un archivo XML.");
            return;
        }
        const lector = new FileReader();
        lector.onload = () => {
            this.#xml = lector.result;
            this.procesarXML();
        };
        lector.readAsText(archivo);
    }

    procesarXML() {
        try {
            this.#datos = $($.parseXML(this.#xml));
        } catch (error) {
            this.#mostrarError("El archivo XML no tiene un formato válido.");
            return;
        }
        this.actualizarTitulo();
        this.generarInformacionGeneral();
        this.generarClasificaciones();
        this.generarMultimedia();
        this.generarAltimetria();
        // Ejercicio 5: aquí irá la creación de CargadorKML, debajo de generarAltimetria()
        this.limpiarSelector();
    }

    // ---------- Tarea 6: encabezado h2 ----------

    actualizarTitulo() {
        const numero = this.#texto("etapa > numero");
        const salida = this.#texto("etapa > salida");
        const meta = this.#texto("etapa > meta");
        const fecha = this.#texto("etapa > fecha").split("-").reverse().join("/");
        $("main > h2").text("Etapa " + numero + ": " + salida + " a " + meta + " (" + fecha + ")");
    }

    // ---------- Tarea 7: información general ----------

    generarInformacionGeneral() {
        const coordenadasSalida = this.#datos.find("etapa > coordenadas_salida").first();
        const coordenadasMeta = this.#datos.find("etapa > coordenadas_meta").first();

        const datos = [
            "Longitud: " + this.#conUnidad("etapa > longitud"),
            "Desnivel: " + this.#conUnidad("etapa > desnivel"),
            "Coordenadas de la salida: " + this.#coordenadas(coordenadasSalida),
            "Coordenadas de la meta: " + this.#coordenadas(coordenadasMeta),
            "Tiempo del ganador: " + this.#texto("etapa > tiempo_ganador")
        ];
        const lista = $("<ul>");
        datos.forEach((dato) => lista.append($("<li>").text(dato)));

        const referencias = $("<ul>");
        this.#datos.find("etapa > referencias > referencia").each((i, referencia) => {
            const url = $(referencia).text().trim();
            const enlace = $("<a>").attr({ href: url, target: "_blank" }).text(url);
            referencias.append($("<li>").append(enlace));
        });

        const seccion = $("<section>");
        seccion.append($("<h3>").text("Datos"));
        seccion.append(lista);
        seccion.append($("<h4>").text("Referencias"));
        seccion.append(referencias);
        $("main").append(seccion);
    }

    // ---------- Tarea 8: clasificaciones ----------

    generarClasificaciones() {
        const clasificaciones = [
            ["etapa > clasificacion_etapa > corredor", "Clasificación de la etapa"],
            ["etapa > clasificacion_general > corredor_general", "Clasificación general"],
            ["etapa > clasificacion_equipos > equipo", "Clasificación general por equipos"]
        ];

        const seccion = $("<section>");
        seccion.append($("<h3>").text("Clasificaciones"));

        clasificaciones.forEach(([selector, titulo]) => {
            const lista = $("<ol>");
            this.#datos.find(selector).each((i, puesto) => {
                lista.append($("<li>").text(this.#describirPuesto($(puesto))));
            });
            seccion.append($("<h4>").text(titulo));
            seccion.append(lista);
        });

        $("main").append(seccion);
    }

    // ---------- Tarea 9: multimedia ----------

    generarMultimedia() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Multimedia"));

        this.#datos.find("etapa > galeria_fotos > foto").each((i, foto) => {
            const imagen = $(document.createElement("img"));
            imagen.attr({
                src: $(foto).text().trim(),
                alt: "Fotografía " + (i + 1) + " de la etapa"
            });
            seccion.append(imagen);
        });

        this.#datos.find("etapa > galeria_videos > video").each((i, video) => {
            const ruta = $(video).text().trim();
            const elemento = $(document.createElement("video")).attr("controls", "");
            elemento.append($("<source>").attr({ src: ruta, type: this.#tipoMime(ruta) }));
            seccion.append(elemento);
        });

        this.#datos.find("etapa > galeria_sonidos > podcast").each((i, sonido) => {
            const ruta = $(sonido).text().trim();
            const elemento = $(document.createElement("audio")).attr("controls", "");
            elemento.append($("<source>").attr({ src: ruta, type: this.#tipoMime(ruta) }));
            seccion.append(elemento);
        });

        $("main").append(seccion);
    }

    // ---------- Tarea 10: altimetría ----------

    generarAltimetria() {
        const seccion = $("<section>");
        seccion.append($("<h3>").text("Altimetría"));
        seccion.append($("<img>").attr({
            src: "xml/altimetria.svg",
            alt: "Gráfico de altimetría de la etapa"
        }));
        $("main").append(seccion);
    }

    // ---------- Tarea 11: limpieza ----------

    limpiarSelector() {
        $("label[for='archivoXML']").remove();
        $("#archivoXML").remove();
    }

    // ---------- Métodos auxiliares privados ----------

    #texto(selector, contexto = this.#datos) {
        return contexto.find(selector).first().text().trim();
    }

    #conUnidad(selector, contexto = this.#datos) {
        const nodo = contexto.find(selector).first();
        const unidad = nodo.attr("unidad");
        const valor = nodo.text().trim();
        return unidad === undefined ? valor : valor + " " + unidad;
    }

    #coordenadas(nodo) {
        return "longitud " + this.#conUnidad("longitud_coord", nodo) +
            ", latitud " + this.#conUnidad("latitud_coord", nodo) +
            ", altitud " + this.#conUnidad("altitud_coord", nodo);
    }

    #describirPuesto(puesto) {
        let texto = puesto.find("nombre_corredor, nombre_equipo").first().text().trim();
        const equipo = puesto.find("equipo_corredor").first().text().trim();
        const diferencia = puesto.find("diferencia_tiempo").first();
        if (equipo !== "") {
            texto += " (" + equipo + ")";
        }
        if (diferencia.length > 0) {
            texto += " - a " + diferencia.text().trim() + " " + diferencia.attr("unidad");
        }
        return texto;
    }

    #tipoMime(ruta) {
        const tipos = {
            mp4: "video/mp4",
            webm: "video/webm",
            mp3: "audio/mpeg",
            ogg: "audio/ogg",
            wav: "audio/wav"
        };
        return tipos[ruta.split(".").pop().toLowerCase()];
    }

    #mostrarError(mensaje) {
        $("main").append($("<p>").attr("id", "errorArchivo").text(mensaje));
    }
}