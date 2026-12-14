class Ciudad {
    constructor(nombre, pais, gentilicio) {
        this.nombre = nombre;
        this.pais = pais;
        this.gentilicio = gentilicio;
        this.poblacion = 0;
        this.latitud = 0;
        this.longitud = 0;
        this.altitud = 0;
        this.apiKey = "4000303c56a82c20a10b753073959389";
        this.meteorologiaActual = null;
    }

    rellenarAtributos(poblacion, latitud, longitud, altitud) {
        this.poblacion = poblacion;
        this.latitud = latitud;
        this.longitud = longitud;
        this.altitud = altitud;
    }

    getCiudad() {
        return this.nombre;
    }

    getPais() {
        return this.pais;
    }

     getInformacionSecundaria() {
        return `<ul>
                    <li>Gentilicio: ${this.gentilicio}</li>
                    <li>Población: ${this.poblacion} habitantes</li>
                </ul>`;
    }

    getMeteorologia() {
        const urlAPI = "https://api.openweathermap.org/data/2.5/weather";        
        return $.ajax({
            url: urlAPI,
            method: "GET",
            dataType: "xml",
            data: {
                lat: this.latitud,
                lon: this.longitud,
                mode: "xml",
                units: "metric",
                lang: "es",
                appid: this.apiKey
            }
        });
    }

    procesarXML(xml) {
        const $xml = $(xml);
        const $temp = $xml.find("temperature");
        const $sensacion = $xml.find("feels_like");
        const $humedad = $xml.find("humidity");
        const $presion = $xml.find("pressure");
        const $vientoVel = $xml.find("wind speed");
        const $vientoDir = $xml.find("wind direction");
        const $sol = $xml.find("sun");
        const $clima = $xml.find("weather");

        this.meteorologiaActual = {
            temperatura: $temp.attr("value") || "",
            unidadTemperatura: $temp.attr("unit") || "celsius",
            sensacionTermica: $sensacion.attr("value") || "",
            humedad: $humedad.attr("value") || "",
            unidadHumedad: $humedad.attr("unit") || "%",
            presion: $presion.attr("value") || "",
            unidadPresion: $presion.attr("unit") || "hPa",
            velocidadViento: $vientoVel.attr("value") || "",
            unidadVelocidadViento: $vientoVel.attr("unit") || "m/s",
            direccionViento: $vientoDir.attr("value") || "",
            codigoDireccionViento: $vientoDir.attr("code") || "",
            salidaSol: $sol.attr("rise") || "",
            puestaSol: $sol.attr("set") || "",
            icono: $clima.attr("icon") || "",
            descripcion: $clima.attr("value") || ""
        };

        return this.meteorologiaActual;
    }

    mostrarMeteorologia() {
        if (!this.meteorologiaActual) {
            return;
        }

        const datos = this.meteorologiaActual;
        const hoy = new Date();
        const dia = String(hoy.getDate()).padStart(2, "0");
        const mes = String(hoy.getMonth() + 1).padStart(2, "0");
        const anio = hoy.getFullYear();
        const fechaFormateada = `${dia}/${mes}/${anio}`;

        const formatearHora = (valorHora) => {
            if (!valorHora) {
                return "N/D";
            }
            const fecha = new Date(valorHora + "Z");
            if (Number.isNaN(fecha.getTime())) {
                return valorHora;
            }
            return fecha.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
        };

        $("main > section").last().next("section").remove();

        const $seccion = $("<section></section>");
        const $h3 = $("<h3></h3>").text(`El tiempo meteorológico hoy (${fechaFormateada})`);

        const $icono = $("<img>")
            .attr("src", datos.icono ? `https://openweathermap.org/img/wn/${datos.icono}@2x.png` : "")
            .attr("alt", datos.descripcion || `Tiempo en ${this.nombre}`);

        const $lista = $("<ul></ul>");
        $lista.append(
            $("<li></li>").text(`Temperatura actual: ${datos.temperatura} ${datos.unidadTemperatura === "celsius" ? "°C" : datos.unidadTemperatura}`),
            $("<li></li>").text(`Sensación térmica: ${datos.sensacionTermica} °C`),
            $("<li></li>").text(`Humedad: ${datos.humedad}${datos.unidadHumedad}`),
            $("<li></li>").text(`Presión atmosférica: ${datos.presion} ${datos.unidadPresion}`),
            $("<li></li>").text(`Velocidad del viento: ${datos.velocidadViento} ${datos.unidadVelocidadViento}`),
            $("<li></li>").text(`Dirección del viento: ${datos.direccionViento}°${datos.codigoDireccionViento ? ` (${datos.codigoDireccionViento})` : ""}`),
            $("<li></li>").text(`Salida del sol: ${formatearHora(datos.salidaSol)}`),
            $("<li></li>").text(`Puesta del sol: ${formatearHora(datos.puestaSol)}`)
        );

        $seccion.append($h3, $icono, $lista);
        $("main").append($seccion);
    }

    // Escribe la información de las coordenadas en la sección pasada por parámetro
    escribeCoordenadas(seccionDestino) {
        let parrafo = document.createElement('p');
        parrafo.textContent = `Coordenadas del punto central -> Latitud: ${this.latitud}°, Longitud: ${this.longitud}°, Altitud: ${this.altitud}m`;
        if (seccionDestino) {
            seccionDestino.appendChild(parrafo);
        }
    }

    verInfo() {
        return `Ciudad: ${this.nombre} (${this.pais}), Gentilicio: ${this.gentilicio}, Población: ${this.poblacion} habitantes.`;
    }
}
const ciudadSalida = new Ciudad("Dos Hermanas", "España", "Nazareno/a");
ciudadSalida.rellenarAtributos(142519, 37.2261917, -5.9241278, 33);

let seccionCiudad = document.createElement('section');

let h3 = document.createElement('h3');
h3.textContent = `${ciudadSalida.getCiudad()}, ${ciudadSalida.getPais()}`;
seccionCiudad.appendChild(h3);

seccionCiudad.insertAdjacentHTML('beforeend', ciudadSalida.getInformacionSecundaria());

let h2Meteorologia = document.querySelector('main h2');
if (h2Meteorologia) {
    h2Meteorologia.insertAdjacentElement('afterend', seccionCiudad);
}

ciudadSalida.escribeCoordenadas(seccionCiudad);

$(() => {
    ciudadSalida.getMeteorologia().done((xml) => {
        ciudadSalida.procesarXML(xml);
        ciudadSalida.mostrarMeteorologia();
    });
});
