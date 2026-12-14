class Carrusel {

    constructor(busqueda) {
        this.busqueda = busqueda;   // término de búsqueda (tag de Flickr)
        this.actual = 0;            // foto que se ve ahora
        this.maximo = 4;            // índice de la última foto (5 fotos: 0..4)
        this.fotografias = [];      // aquí se guardan las 5 fotos procesadas
    }

    // TAREA 4: llamada AJAX a Flickr, devuelve un objeto JSON
    getFotografias() {
        const url = "https://www.flickr.com/services/feeds/photos_public.gne?jsoncallback=?";

        return $.ajax({
            url: url,
            dataType: "json",
            method: "GET",
            data: {
                tags: this.busqueda,
                tagmode: "any",
                format: "json"
            }
        });
    }

    // TAREA 5: extrae la información de 5 fotografías del JSON
    procesarJSONFotografias(datos) {
        this.fotografias = [];

        for (let i = 0; i <= this.maximo && i < datos.items.length; i++) {
            const item = datos.items[i];
            // El feed devuelve la miniatura (_m, 240px).
            // Con el sufijo _z se obtiene 640 en el borde más grande.
            const urlGrande = item.media.m.replace("_m.", "_z.");

            this.fotografias.push({
                titulo: item.title,
                url: urlGrande
            });
        }
        return this.fotografias;
    }

    // TAREA 6: muestra la primera foto dentro de un artículo con h2
    mostrarFotografias() {
        const articulo = $("<article></article>");
        const encabezado = $("<h2></h2>").text("Instantáneas de LaVuelta");
        const imagen = $("<img />")
            .attr("src", this.fotografias[0].url)
            .attr("alt", this.fotografias[0].titulo);

        articulo.append(encabezado);
        articulo.append(imagen);
        $("main").append(articulo);

        // TAREA 7: cambia de foto cada 3 segundos
        setInterval(this.cambiarFotografia.bind(this), 3000);
    }

    // TAREA 7: avanza a la siguiente foto y vuelve a la primera al final
    cambiarFotografia() {
        this.actual++;
        if (this.actual > this.maximo) {
            this.actual = 0;
        }
        $("main > article > img")
            .attr("src", this.fotografias[this.actual].url)
            .attr("alt", this.fotografias[this.actual].titulo);
    }

    // Orquesta todo: pide el JSON, lo procesa y lo muestra
    iniciar() {
        this.getFotografias()
            .done((datos) => {
                this.procesarJSONFotografias(datos);
                this.mostrarFotografias();
            })
            .fail(() => {
                console.error("No se pudieron obtener las fotografías de Flickr");
            });
    }
}