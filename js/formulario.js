class Formulario {
    constructor() {
        this.puntuacion = 0;
        this.dureza = "";
        this.descripcion = "";
        this.usuario = "";

        const boton = document.querySelector('form button[type="submit"]');
        boton.addEventListener('click', this.analizar.bind(this));
    }

    analizar(event) {
        // Evita que el submit recargue la página y borre el resultado
        event.preventDefault();

        const form = event.target.closest('form');
        this.puntuacion = 0; // se reinicia para que no se acumule al pulsar varias veces

        // Respuestas que puntúan
        const numero = form.querySelector('input[name="numEtapa"]').value;
        if (Number(numero) === 17) this.puntuacion++;

        const fecha = form.querySelector('input[name="fechaEtapa"]').value;
        if (fecha === "2026-09-09") this.puntuacion++;

        const salida = form.querySelector('select[name="salidaEtapa"]').value;
        if (salida === "salida16") this.puntuacion++;

        const llegada = form.querySelector('select[name="llegadaEtapa"]').value;
        if (llegada === "llegada17") this.puntuacion++;

        const tipo = form.querySelector('input[name="tipoEtapa"]:checked');
        if (tipo && tipo.value === "llana") this.puntuacion++;

        const hitos = Array.from(form.querySelectorAll('input[name="hitos"]:checked'))
            .map(hito => hito.value)
            .sort()
            .join(",");
        if (hitos === "bonificado") this.puntuacion++;

        const longitud = form.querySelector('input[name="longitudEtapa"]').value;
        if (Number(longitud) === 185) this.puntuacion++;

        const desnivel = form.querySelector('input[name="desnivelEtapa"]').value;
        if (Number(desnivel) === 1084) this.puntuacion++;

        // Respuestas que no puntúan, pero se necesitan para el mensaje
        this.dureza = form.querySelector('input[name="durezaEtapa"]').value;
        this.descripcion = form.querySelector('textarea[name="descripcionEtapa"]').value;
        this.usuario = form.querySelector('input[name="nombreEstudiante"]').value;

        this.calificar(form);
    }

    calificar(form) {
        // Elimina el mensaje anterior si lo hubiera
        const anterior = document.querySelector('#calificacion');
        if (anterior) anterior.remove();

        const parrafo = document.createElement('p');
        parrafo.id = 'calificacion';
        parrafo.textContent = `${this.usuario}, has obtenido ${this.puntuacion} puntos, ` +
            `la dureza que has asignado a la etapa es: ${this.dureza} ` +
            `y tu descripción es: ${this.descripcion}`;

        form.insertAdjacentElement('afterend', parrafo);
    }
}

const formulario = new Formulario();