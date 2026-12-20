<?php
/*
 * Clase GestorBaseDatos - Capa de Modelo y Persistencia (LaVuelta2026)
 * 
 * Gestiona la conexión con el servidor MySQL, la creación y mantenimiento de la
 * base de datos en Tercera Forma Normal (3FN), la importación de datos desde
 * ficheros heterogéneos (SQL, CSV, JSON y XML), la extracción web mediante scraping
 * y las consultas SQL necesarias para generar las clasificaciones oficiales de LaVuelta 2026.
 *
 * v1 - Jaime Solís Martínez 
 * v2 - B. Cristina Pelayo García-Bustelo
 * v3 - Raúl Ibáñez Cabal
 */

declare(strict_types=1);
require_once 'scraper.php';

class GestorBaseDatos
{
    /* URL base que contiene las clasificaciones para usar en el scraper */
    private string $urlBaseEtapa = "https://www.lavuelta.es/es/clasificaciones/etapa-";

    private string $server;
    private string $username;
    private string $password;
    private string $database;

    public function __construct()
    {
        $this->server   = "localhost";
        $this->username = "DBUSERSEW";
        $this->password = "DBPSWDSEW";
        $this->database = "lavuelta2026";
    }
    
    /* Establece una conexión con el servidor de bases de datos MySQL */
    private function conectarServidor(): mysqli
    {
        try {
            return new mysqli($this->server, $this->username, $this->password);
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con el servidor de base de datos: " . $e->getMessage());
        }
    }   

    /* Establece una conexión con la base de datos */
    private function conectarBaseDatos(): mysqli
    {
        try {
            $conexion = new mysqli($this->server, $this->username, $this->password, $this->database);
            $conexion->set_charset("utf8mb4"); /* Codificación de caracteres para nombres con tildes */
            return $conexion;
        } catch (mysqli_sql_exception $e) {
            throw new Exception("No se pudo conectar con la base de datos '{$this->database}': " . $e->getMessage());
        }
    }

    /* Lee y valida el contenido de un archivo .sql ubicado en la carpeta scripts-SQL */
    private function leerScriptSQL(string $nombreScript): string
    {
        $ruta = __DIR__ . "/scripts-SQL/" . $nombreScript;

        if (!file_exists($ruta)) {
            throw new Exception("No se encuentra el archivo '$ruta'.");
        }

        $contenido = file_get_contents($ruta);
        if ($contenido === false) {
            throw new Exception("No se pudo leer el contenido de '$ruta'.");
        }

        return $contenido;
    }

    /* TODO: Crea la base de datos y todas sus tablas ejecutando el script SQL inicial */
    /* Requiere control de excepciones y finally */
    public function crearBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->multi_query($this->leerScriptSQL("crearBD-Lavuelta2026.sql"));
            while ($conexion->more_results() && $conexion->next_result());
            return "Base de datos creada correctamente.";
        } catch (Exception $e) {
            return "Error al crear la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* TODO: Elimina por completo la base de datos (estructura y datos) ejecutando el script SQL de borrado */
    /* Requiere control de excepciones y finally */
    public function borrarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->query($this->leerScriptSQL("borrarBD-Lavuelta2026.sql"));
            return "Base de datos borrada correctamente.";
        } catch (Exception $e) {
            return "Error al borrar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }
    
    /* TODO: Vacía el contenido de todas las tablas ejecutando el script SQL de reinicialización */
    /* Es necesario rereactivar las claves foráneas antes de finalizar el método */ 
    /* Requiere control de excepciones y finally */
    public function inicializarBaseDatos(): string
    {
        $conexion = null;
        try {
            $conexion = $this->conectarServidor();
            $conexion->multi_query($this->leerScriptSQL("reinicializarBD-Lavuelta2026.sql"));
            while ($conexion->more_results() && $conexion->next_result());
            return "Base de datos inicializada correctamente.";
        } catch (Exception $e) {
            return "Error al inicializar la base de datos: " . $e->getMessage();
        } finally {
            if ($conexion !== null) {
                $conexion->query("SET FOREIGN_KEY_CHECKS = 1"); /* Reactivar claves foráneas */
                $conexion->close();
            }
        }
    }
    
    /* TODO: Carga la información de las 21 etapas de la carrera desde el archivo en formato CSV (etapas.csv) */
    /* Requiere control de excepciones y finally */
    public function cargarCSV(): string
    {
        $conexion = null;
        $sentencia = null;
        $fichero = null;
        try {
            $fichero = fopen(__DIR__ . "/etapas.csv", "r");
            if ($fichero === false) {
                throw new Exception("No se pudo abrir etapas.csv.");
            }

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarEtapa.sql"));
            $etapa = 0;
            $fecha = "";
            $salida = "";
            $llegada = "";
            $kilometros = 0.0;
            $sentencia->bind_param("isssd", $etapa, $fecha, $salida, $llegada, $kilometros);

            fgetcsv($fichero, 0, ";", "\"", ""); /* Cabecera */
            $total = 0;
            while (($fila = fgetcsv($fichero, 0, ";", "\"", "")) !== false) {
                $etapa = (int) $fila[0];
                $fecha = trim($fila[1]);
                $llegada = trim($fila[3]);
                $kilometros = (float) str_replace(",", ".", $fila[4]);
                $sentencia->execute();
                $total++;
            }
            return "Se han cargado $total etapas.";
        } catch (Exception $e) {
            return "Error al cargar las etapas: " . $e->getMessage();
        } finally {
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
            if (is_resource($fichero)) {
                fclose($fichero);
            }
        }
    }

    /* TODO: Carga los equipos y sus corredores desde el archivo en formato JSON (lavuelta.json) */
    /* Requiere control de excepciones y finally */
    public function cargarJSON(): string
    {
        $conexion = null;
        $sentenciaEquipo = null;
        $sentenciaCorredor = null;
        try {
            $contenido = file_get_contents(__DIR__ . "/../js/lavuelta.json");
            if ($contenido === false) {
                throw new Exception("No se pudo leer lavuelta.json.");
            }
            $datos = json_decode($contenido, true, 512, JSON_THROW_ON_ERROR);

            $conexion = $this->conectarBaseDatos();
            $sentenciaEquipo = $conexion->prepare($this->leerScriptSQL("insertarEquipo.sql"));
            $sentenciaCorredor = $conexion->prepare($this->leerScriptSQL("insertarCorredor.sql"));

            $idEquipo = 0;
            $codigoUci = "";
            $nombreEquipo = "";
            $dorsal = 0;
            $nombreCorredor = "";
            $nacionalidad = "";
            $sentenciaEquipo->bind_param("iss", $idEquipo, $codigoUci, $nombreEquipo);
            $sentenciaCorredor->bind_param("issi", $dorsal, $nombreCorredor, $nacionalidad, $idEquipo);

            $totalEquipos = 0;
            $totalCorredores = 0;
            foreach ($datos["equipos"] as $equipo) {
                $idEquipo++; /* El JSON no trae id de equipo: se numeran por orden */
                $codigoUci = $equipo["codigo_uci"];
                $nombreEquipo = $equipo["nombre"];
                $sentenciaEquipo->execute();
                $totalEquipos++;

                foreach ($equipo["corredores"] as $corredor) {
                    $dorsal = (int) $corredor["dorsal"];
                    $nombreCorredor = trim($corredor["nombre"] . " " . $corredor["apellidos"]);
                    $nacionalidad = $corredor["nacionalidad_codigo"];
                    $sentenciaCorredor->execute();
                    $totalCorredores++;
                }
            }
            return "Se han cargado $totalEquipos equipos y $totalCorredores corredores.";
        } catch (Exception $e) {
            return "Error al cargar equipos y corredores: " . $e->getMessage();
        } finally {
            if ($sentenciaEquipo !== null) {
                $sentenciaEquipo->close();
            }
            if ($sentenciaCorredor !== null) {
                $sentenciaCorredor->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* TODO: Carga los abandonos de la carrera desde el archivo en formato XML (abandonos.xml) */
    /* Requiere control de excepciones y finally */
    public function cargarXML(): string
    {
        $conexion = null;
        $sentencia = null;
        try {
            $contenido = file_get_contents(__DIR__ . "/abandonos.xml");
            if ($contenido === false) {
                throw new Exception("No se pudo leer abandonos.xml.");
            }
            $xml = new SimpleXMLElement($contenido);

            $conexion = $this->conectarBaseDatos();
            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarAbandono.sql"));
            $dorsal = 0;
            $etapaAbandono = 0;
            $motivo = "";
            $sentencia->bind_param("iis", $dorsal, $etapaAbandono, $motivo);

            $total = 0;
            foreach ($xml->etapa as $etapa) {
                $etapaAbandono = (int) $etapa["numero"];
                foreach ($etapa->abandono as $abandono) {
                    $dorsal = (int) $abandono["dorsal"];
                    $motivo = trim((string) $abandono);
                    $sentencia->execute();
                    $total++;
                }
            }
            return "Se han cargado $total abandonos.";
        } catch (Exception $e) {
            return "Error al cargar los abandonos: " . $e->getMessage();
        } finally {
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* TODO */
    /* Llama al scraper para obtener los corredores clasificados en una etapa concreta */
    /* Para la etapa 21 los datos se leen de etapa21.csv */
    /* Requiere control de excepciones y finally en la lectura del fichero csv */
    private function descargarDatosEtapa(int $numEtapa): array
    {
        if ($numEtapa === 21) {
            $corredores = [];
            $fichero = null;
            try {
                $fichero = fopen(__DIR__ . "/etapa21.csv", "r");
                if ($fichero === false) {
                    throw new Exception("No se pudo abrir etapa21.csv.");
                }
                fgetcsv($fichero, 0, ";", "\"", ""); /* Cabecera */
                while (($fila = fgetcsv($fichero, 0, ";", "\"", "")) !== false) {
                    $corredores[] = new Corredor(
                        $fila[0], $fila[1], $fila[2], $fila[3],
                        $fila[4], $fila[5], $fila[6], $fila[7]
                    );
                }
            } finally {
                if (is_resource($fichero)) {
                    fclose($fichero);
                }
            }
            return $corredores;
        }

        $scraper = new ScraperVuelta($this->urlBaseEtapa . $numEtapa);
        return $scraper->procesar();
    }
    
    /* TODO: Vacía las clasificaciones previas y carga desde la etapa 1 hasta la etapa indicada utilizando el método descargarDatosEtapa */
    /* Se debe configurar el tiempo limite con set_time_limit para evitar el limite de tiempo de PHP para operaciones largas */
    /* Requiere control de excepciones y finally */
    
    public function obtenerClasificacionEtapas(int $etapa): string
    {
        set_time_limit(600);

        $conexion = null;
        $sentencia = null;
        try {
            $conexion = $this->conectarBaseDatos();
            $conexion->query($this->leerScriptSQL("vaciarClasificacionEtapa.sql"));

            $sentencia = $conexion->prepare($this->leerScriptSQL("insertarClasificacionEtapa.sql"));
            $numEtapa = 0;
            $dorsal = 0;
            $posicion = 0;
            $tiempo = 0;
            $bonificacion = 0;
            $penalizacion = 0;
            $sentencia->bind_param("iiiiii", $numEtapa, $dorsal, $posicion, $tiempo, $bonificacion, $penalizacion);

            for ($numEtapa = 1; $numEtapa <= $etapa; $numEtapa++) {
                foreach ($this->descargarDatosEtapa($numEtapa) as $corredor) {
                    $dorsal = (int) $corredor->dorsal;
                    if ($dorsal === 0) {
                        continue; /* Etapa sin clasificación publicada: el scraper devuelve "Sin datos" */
                    }
                    $posicion = (int) $corredor->puesto;
                    $tiempo = $this->tiempoEnSegundos($corredor->tiempo);
                    $bonificacion = $this->tiempoEnSegundos($corredor->bonificacion);
                    $penalizacion = $this->tiempoEnSegundos($corredor->penalizacion);
                    $sentencia->execute();
                }
            }
            return "Clasificaciones de las etapas 1 a $etapa cargadas correctamente.";
        } catch (Exception $e) {
            return "Error al cargar las clasificaciones: " . $e->getMessage();
        } finally {
            if ($sentencia !== null) {
                $sentencia->close();
            }
            if ($conexion !== null) {
                $conexion->close();
            }
        }
    }

    /* TODO: Método que abre una única conexión, detecta cual es la última etapa y devuelve todos los datos de las clasificaciones */
    /* Requiere control de excepciones y finally */
    public function obtenerDatosClasificaciones(): array
{
    $conexion = null;
    try {
        $conexion = $this->conectarBaseDatos();

        $resultado = $conexion->query("SELECT MAX(etapa) AS ultima FROM clasificacion_etapa");
        $fila = $resultado->fetch_assoc();
        $resultado->free();
        $etapa = (int) ($fila['ultima'] ?? 0);

        if ($etapa === 0) {
            return [
                'etapaActual' => 0,
                'infoEtapa'   => "",
                'etapa'       => [],
                'general'     => [],
                'equipos'     => []
            ];
        }

        return [
            'etapaActual' => $etapa,
            'infoEtapa'   => $this->obtenerInfoEtapa($conexion, $etapa),
            'etapa'       => $this->obtenerClasificacionEtapaIndividual($conexion, $etapa),
            'general'     => $this->obtenerClasificacionGeneral($conexion, $etapa),
            'equipos'     => $this->obtenerClasificacionEquipos($conexion, $etapa)
        ];
    } catch (Exception $e) {
        throw new Exception("Error al obtener las clasificaciones: " . $e->getMessage());
    } finally {
        if ($conexion !== null) {
            $conexion->close();
        }
    }
}

    /* TODO: Devuelve el texto ("Salida > Llegada - dd/mm/aaaa") de una etapa concreta */
    private function obtenerInfoEtapa(mysqli $conexion, int $etapa): string
{
    $sentencia = null;
    try {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarInfoEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $sentencia->bind_result($salida, $llegada, $fecha);

        if ($sentencia->fetch()) {
            $fechaFormateada = (new DateTime($fecha))->format("d/m/Y");
            return "$salida > $llegada - $fechaFormateada";
        }
        return "";
    } finally {
        if ($sentencia !== null) {
            $sentencia->close();
        }
    }
}

    /* TODO: Clasificación individual de una etapa concreta */
    private function obtenerClasificacionEtapaIndividual(mysqli $conexion, int $etapa): array
{
    $sentencia = null;
    try {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEtapa.sql"));
        $sentencia->bind_param("i", $etapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => (int) $fila['posicion'],
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo']
            ];
        }
        $resultado->free();
        return $clasificacion;
    } finally {
        if ($sentencia !== null) {
            $sentencia->close();
        }
    }
}

    /* TODO: Clasificación general individual acumulada hasta $hastaEtapa */
    private function obtenerClasificacionGeneral(mysqli $conexion, int $hastaEtapa): array
{
    $sentencia = null;
    try {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionGeneral.sql"));
        $sentencia->bind_param("ii", $hastaEtapa, $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $clasificacion = [];
        $posicion = 1;
        while ($fila = $resultado->fetch_assoc()) {
            $clasificacion[] = [
                'posicion'     => $posicion++,
                'dorsal'       => (int) $fila['dorsal'],
                'ciclista'     => $fila['ciclista'],
                'nacionalidad' => $fila['nacionalidad'],
                'equipo'       => $fila['equipo'],
                'tiempo'       => $fila['tiempo_total']
            ];
        }
        $resultado->free();
        return $clasificacion;
    } finally {
        if ($sentencia !== null) {
            $sentencia->close();
        }
    }
}

    /* TODO: Clasificación general por equipos hasta $hastaEtapa (suma de los 3 mejores tiempos por etapa) */
    private function obtenerClasificacionEquipos(mysqli $conexion, int $hastaEtapa): array
{
    $sentencia = null;
    try {
        $sentencia = $conexion->prepare($this->leerScriptSQL("consultarClasificacionEquipos.sql"));
        $sentencia->bind_param("i", $hastaEtapa);
        $sentencia->execute();
        $resultado = $sentencia->get_result();

        $contados = [];  /* [etapa][id_equipo] => tiempos ya sumados (máx. 3) */
        $equipos = [];   /* id_equipo => datos y segundos acumulados */
        while ($fila = $resultado->fetch_assoc()) {
            $etapa = (int) $fila['etapa'];
            $id = (int) $fila['id_equipo'];

            $contados[$etapa][$id] = $contados[$etapa][$id] ?? 0;
            if ($contados[$etapa][$id] >= 3) {
                continue;
            }
            $contados[$etapa][$id]++;

            if (!isset($equipos[$id])) {
                $equipos[$id] = [
                    'codigo_uci' => $fila['codigo_uci'],
                    'equipo'     => $fila['equipo'],
                    'segundos'   => 0
                ];
            }
            $equipos[$id]['segundos'] += (int) $fila['tiempo_segundos'];
        }
        $resultado->free();

        uasort($equipos, fn(array $a, array $b): int => $a['segundos'] <=> $b['segundos']);

        $clasificacion = [];
        $posicion = 1;
        foreach ($equipos as $equipo) {
            $s = $equipo['segundos'];
            $clasificacion[] = [
                'posicion'   => $posicion++,
                'codigo_uci' => $equipo['codigo_uci'],
                'equipo'     => $equipo['equipo'],
                'tiempo'     => sprintf("%02d:%02d:%02d", intdiv($s, 3600), intdiv($s % 3600, 60), $s % 60)
            ];
        }
        return $clasificacion;
    } finally {
        if ($sentencia !== null) {
            $sentencia->close();
        }
    }
}


    /* Convierte cadenas de tiempo ("04h 58' 01''", "B : 10''") a segundos enteros */
    private function tiempoEnSegundos(string $tiempo): int
    {
        $limpio = trim(str_replace(['B :', 'P :', '+', 'h', "''", "'"], ' ', $tiempo));

        if ($limpio === '' || $limpio === '-') {
            return 0;
        }

        $partes = array_map('intval', preg_split('/\s+/', $limpio));

        if (count($partes) === 3) {
            return ($partes[0] * 3600) + ($partes[1] * 60) + $partes[2];
        }
        if (count($partes) === 2) {
            return ($partes[0] * 60) + $partes[1];
        }

        return $partes[0] ?? 0;
    }

} // Fin de la clase GestorBaseDatos
