Este es un archivo `README.md` diseñado para documentar técnicamente tu aplicación de cálculo térmico. Está estructurado para ser claro tanto para usuarios como para otros desarrolladores.

---

# Calculador Térmico Balcarce - Mendoza

Este es un sistema dinámico basado en web para el **cálculo de carga térmica y dimensionamiento de radiadores**. La herramienta permite determinar la cantidad de secciones de radiador necesarias para diferentes ambientes basándose en variables climáticas locales (Mendoza), características constructivas de los muros y parámetros de la caldera.

## 🚀 Funcionalidades Principales

* **Cálculo de Emisión Dinámica:** Ajusta la emisión de las secciones de radiador según el $\Delta T$ real (Temperatura de impulsión de caldera vs. Temperatura ambiente).
* **Gestión de Ambientes:** Permite agregar, eliminar y configurar parámetros específicos por habitación (Superficie, vidrios, renovaciones de aire).
* **Base de Datos Constructiva:** Incluye coeficientes de transmitancia térmica ($U$) para los tipos de muros más comunes en la región.
* **Persistencia y Exportación:**
    * Generación de reportes listos para imprimir o guardar en PDF.
    * Guardado y apertura de proyectos en formato `.json`.
    * Exportación de datos a Excel.
* **Cálculo de Potencia de Caldera:** Sugiere la potencia necesaria aplicando un margen de seguridad del 15% sobre la carga total.

## 🛠️ Detalles Técnicos

### Variables de Entrada Globales
* **Temperatura Exterior de Cálculo:** Por defecto $-4$°C (Estándar para zonas frías de Mendoza).
* **Kcal/h Nominales:** Basado en el estándar de catálogo (habitualmente $\Delta T = 60$).
* **Máximo de Secciones:** Límite de elementos por radiador para optimizar la distribución del calor.

### Fórmulas Utilizadas
El sistema calcula la carga térmica ($Q$) considerando:
1.  **Pérdidas por Conducción:** Basadas en la superficie, el coeficiente $U$ del muro y la diferencia de temperatura ($\Delta T$ clima).
2.  **Pérdidas por Vidriado:** Coeficiente estándar de $5.0$ para superficies vidriadas.
3.  **Pérdidas por Infiltración:** Basadas en las renovaciones de aire por hora ($Renov/h$) y el volumen estimado del ambiente.

### Estructura de Archivos
* `index.html`: Estructura de la interfaz y lógica principal de cálculo.
* `style.css`: Estilos visuales y reglas específicas para impresión.
* `frigorias.js`: Script adicional para cálculos de refrigeración (opcional).
* `guardar.js`: Lógica para el manejo de archivos locales (JSON y Excel).

## 📋 Clasificación de Muros (Coeficiente U)

| Tipo | Descripción | Valor U |
| :--- | :--- | :--- |
| **A** | Ladrillo Macizo de 20 cm | 1.80 |
| **B** | Ladrillo Hueco de 18 cm | 1.60 |
| **C** | Ladrillo Macizo de 30 cm | 1.45 |
| **D** | Muro con aislación térmica | 0.40 |

## 📦 Instalación y Uso

1.  Descarga los archivos en una carpeta local.
2.  Asegúrate de tener el logo `LOGOTIPO_BALCARCE_2025.jpg` en la misma carpeta para que se visualice en el reporte.
3.  Abre el archivo `index.html` en cualquier navegador moderno.
4.  No requiere conexión a internet (funciona 100% offline).

---

**Desarrollado por:** Dario Soto
**Contacto:** 261 621-8342
*Balcarce - Ingeniería Térmica (2026)*