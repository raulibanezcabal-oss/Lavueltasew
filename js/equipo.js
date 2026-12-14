// TAREA 3: clase Ciclista, encima de Equipo
class Ciclista {
    constructor(dorsal, nombre, apellidos, fechaNacimiento, nacionalidad, nacionalidadCodigo) {
        this.dorsal = dorsal;
        this.nombre = nombre;
        this.apellidos = apellidos;
        this.fechaNacimiento = fechaNacimiento;
        this.nacionalidad = nacionalidad;
        this.nacionalidadCodigo = nacionalidadCodigo;
    }

    getNombreCompleto() {
        return `${this.nombre} – ${this.apellidos}`;
    }

    getDorsal() {
        return this.dorsal;
    }

    getInformacionAdicional() {
        return `${this.fechaNacimiento}, ${this.nacionalidad}`;
    }
}

class Equipo {
    constructor(nombre, codigoUCI, pais) {
        this.nombre = nombre;
        this.codigoUCI = codigoUCI;
        this.pais = pais;
        this.director = "";
        this.categoria = "";
        this.paginaWeb = "";
        this.alineacion = [];          // TAREA 5: colección de objetos Ciclista
    }

    rellenarAtributos(director, categoria, paginaWeb) {
        this.director = director;
        this.categoria = categoria;
        this.paginaWeb = paginaWeb;
    }

    datosBasicos() {
        return `Equipo: ${this.nombre} (Código UCI: ${this.codigoUCI})`;
    }

    getPais() {
        return this.pais;
    }

    getInformacionSecundaria() {
        return `<ul>
                    <li>Director/Gerente: ${this.director}</li>
                    <li>Categoría: ${this.categoria}</li>
                </ul>`;
    }

    getPaginaWeb(seccionDestino) {
        let parrafo = document.createElement('p');
        let enlace = document.createElement('a');
        enlace.href = this.paginaWeb;
        enlace.textContent = `Ficha oficial de ${this.nombre} en La Vuelta`;
        enlace.title = `Sitio web oficial de ${this.nombre}`;
        parrafo.appendChild(enlace);
        if (seccionDestino) {
            seccionDestino.appendChild(parrafo);
        }
    }

    // TAREA 4: lectura del JSON y filtrado por código UCI
    async leerEquipo() {
        try {
            const respuesta = await fetch("js/lavuelta.json");
            if (!respuesta.ok) {
                throw new Error(`Error HTTP: ${respuesta.status}`);
            }
            const datos = await respuesta.json();

            const equipoEncontrado = datos.equipos.find(
                equipo => equipo.codigo_uci === this.codigoUCI
            );

            if (!equipoEncontrado) {
                throw new Error(`No se encontró el equipo con código UCI ${this.codigoUCI}`);
            }

            this.alinearCiclistas(equipoEncontrado);
        } catch (error) {
            console.error("No se pudo leer lavuelta.json:", error);
        }
    }

    // TAREA 5: crear un Ciclista por cada corredor y guardarlo en alineacion
    alinearCiclistas(equipoJSON) {
        this.alineacion = [];
        equipoJSON.corredores.forEach(corredor => {
            const ciclista = new Ciclista(
                corredor.dorsal,
                corredor.nombre,
                corredor.apellidos,
                corredor.fecha_nacimiento,
                corredor.nacionalidad,
                corredor.nacionalidad_codigo
            );
            this.alineacion.push(ciclista);
        });
    }

    // TAREA 6: pintar la alineación en equipo.html, ordenada por dorsal
    mostrarAlineacion() {
        const seccion = document.querySelector('#alineacion');
        if (!seccion) {
            return;
        }

        const ordenados = [...this.alineacion].sort(
            (a, b) => a.getDorsal() - b.getDorsal()
        );

        ordenados.forEach(ciclista => {
            const tarjeta = document.createElement('article');

            const nombre = document.createElement('h4');
            nombre.textContent = ciclista.getNombreCompleto();

            const imagen = document.createElement('img');
            imagen.src = "multimedia/ciclista-generico.png";
            imagen.width = 128;
            imagen.height = 128;
            imagen.alt = "Icono genérico de ciclista";

            const dorsal = document.createElement('p');
            dorsal.textContent = `Dorsal: ${ciclista.getDorsal()}`;

            const info = document.createElement('p');
            info.textContent = ciclista.getInformacionAdicional();

            tarjeta.append(nombre, imagen, dorsal, info);
            seccion.appendChild(tarjeta);
        });
    }
}

const equipoActual = new Equipo("Alpecin-Premier Tech", "APC", "Bélgica");
equipoActual.rellenarAtributos("WILLEMS Frederik / KEUKELEIRE Jens", "UCI WorldTour", "https://www.lavuelta.es/es/equipo/APT/alpecin-premier-tech");

let seccionEquipo = document.createElement('section');

let h3 = document.createElement('h3');
h3.textContent = `${equipoActual.nombre} - Código UCI: ${equipoActual.codigoUCI} - País: ${equipoActual.getPais()}`;
seccionEquipo.appendChild(h3);

seccionEquipo.insertAdjacentHTML('beforeend', equipoActual.getInformacionSecundaria());

let h2Equipo = document.querySelector('main > h2');
if (h2Equipo) {
    h2Equipo.insertAdjacentElement('afterend', seccionEquipo);
}
equipoActual.getPaginaWeb(seccionEquipo);

// TAREAS 4 y 6: leer el JSON y, cuando termine, mostrar la alineación
equipoActual.leerEquipo().then(() => equipoActual.mostrarAlineacion());