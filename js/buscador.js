class Buscador {
    constructor() {
        this.lupa = document.querySelector('search label img');
        this.campo = document.querySelector('search input');

        this.lupa.addEventListener('click', this.buscar.bind(this));
        this.campo.addEventListener('keypress', (evento) => {
            if (evento.key === 'Enter') {
                this.buscar();
            }
        });
    }

    buscar() {
        this.limpiar_busqueda();

        const resultados = [];
        const texto_buscar = this.campo.value.trim();

        if (texto_buscar !== '') {
            // Se escapan los caracteres especiales para que "(" o "?" no rompan la RegExp
            const texto_regex = texto_buscar.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            const regex = new RegExp(texto_regex, 'gi');

            const recorrido = document.createTreeWalker(
                document.querySelector('body'),
                NodeFilter.SHOW_TEXT
            );

            let nodo = recorrido.nextNode();
            while (nodo) {
                const etiqueta = nodo.parentElement.tagName;
                regex.lastIndex = 0; // con el flag 'g', test() recuerda la posición anterior
                if (etiqueta !== 'SCRIPT' && etiqueta !== 'STYLE' && regex.test(nodo.textContent)) {
                    resultados.push(nodo);
                }
                nodo = recorrido.nextNode();
            }

            resultados.forEach(node => {
                const partes = node.textContent.split(new RegExp(`(${texto_regex})`, 'gi'));
                node.replaceWith(...partes.map((parte, indice) => {
                    if (indice % 2 === 0) return document.createTextNode(parte);
                    const marca = document.createElement('mark');
                    marca.textContent = parte;
                    return marca;
                }));
            });
        }
    }

    limpiar_busqueda() {
        document.querySelectorAll('mark').forEach(marca => {
            marca.replaceWith(document.createTextNode(marca.textContent));
        });
        document.body.normalize();
    }
}

const buscador = new Buscador();