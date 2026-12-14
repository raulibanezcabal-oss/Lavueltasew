class Noticias {

    constructor(busqueda) {
        this.busqueda = busqueda;   // término de búsqueda en TheNewsApi
        // Parte fija de la URL de la API (el término de búsqueda se añade en buscar())
        this.url = "https://api.thenewsapi.com/v1/news/all?api_token=Sg3lZXz2veVrXT0H8BG5mS6heGACyogxsrpTdTkL&language=es";
        this.noticias = [];         // noticias ya procesadas
    }

    // TAREA 4: llamada con fetch(), devuelve una promesa que entrega el JSON
    buscar() {
        const direccion = this.url + "&search=" + encodeURIComponent(this.busqueda);

        return fetch(direccion)
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error("Error " + respuesta.status + " al consultar TheNewsApi");
                }
                return respuesta.json();
            });
    }

    // TAREA 5: extrae del JSON los datos que se van a mostrar
    procesarInformacion(json) {
        const lista = json.data || [];

        this.noticias = lista.map(noticia => ({
            titular: noticia.title,
            entradilla: noticia.description || noticia.snippet || "",
            enlace: noticia.url,
            fuente: noticia.source
        }));

        return this.noticias;
    }

    // TAREA 6: crea la sección "Noticias" en index.html (debajo del carrusel)
    mostrarNoticias() {
        const $seccion = $("<section></section>");
        $seccion.append($("<h3></h3>").text("Noticias"));

        if (this.noticias.length === 0) {
            $seccion.append($("<p></p>").text("No se han encontrado noticias."));
        }

        this.noticias.forEach(noticia => {
            const $enlace = $("<a></a>")
                .attr("href", noticia.enlace)
                .attr("title", "Leer la noticia completa en " + noticia.fuente)
                .text("Leer más en " + noticia.fuente);

            const $articulo = $("<article></article>");
            $articulo.append(
                $("<h4></h4>").text(noticia.titular),
                $("<p></p>").text(noticia.entradilla),
                $("<p></p>").append($enlace)
            );

            $seccion.append($articulo);
        });

        $("main").append($seccion);
    }

    // Orquesta todo: busca, procesa y muestra
    iniciar() {
        this.buscar()
            .then(json => {
                this.procesarInformacion(json);
                this.mostrarNoticias();
            })
            .catch(error => {
                console.error("No se pudieron obtener las noticias:", error);
            });
    }
}

// El script se carga con defer, así que el DOM ya está listo cuando llega aquí
const noticias = new Noticias('"Vuelta a España" + "Alpecin-Premier Tech"');
noticias.iniciar();