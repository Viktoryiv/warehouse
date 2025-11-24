/**
 * Export Manager - экспорт данных в различные форматы
 */
class ExportManager {
    constructor(utils, i18n) {
        this.utils = utils;
        this.i18n = i18n;
    }

    // Экспорт в CSV
    exportToCSV(data, filename = 'export.csv', headers = null) {
        try {
            let csv = '';

            // Добавляем заголовки, если они указаны
            if (headers && Array.isArray(headers)) {
                csv += headers.join(',') + '\n';
            } else if (data.length > 0 && typeof data[0] === 'object') {
                // Автоматически определяем заголовки из первого объекта
                csv += Object.keys(data[0]).join(',') + '\n';
            }

            // Добавляем данные
            data.forEach(row => {
                if (typeof row === 'object') {
                    const values = Object.values(row).map(value => {
                        // Экранируем кавычки и запятые
                        const str = String(value || '');
                        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
                            return `"${str.replace(/"/g, '""')}"`;
                        }
                        return str;
                    });
                    csv += values.join(',') + '\n';
                } else {
                    csv += row + '\n';
                }
            });

            // Создаем и скачиваем файл
            const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
            const link = document.createElement('a');
            link.href = URL.createObjectURL(blob);
            link.download = filename;
            link.click();
            URL.revokeObjectURL(link.href);

            this.utils.showMessage(`Файл ${filename} успешно экспортирован`, 'success');
        } catch (error) {
            console.error('Export to CSV error:', error);
            const errorMsg = this.i18n ? this.i18n.t('export.csvError') : 'Ошибка при экспорте в CSV';
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    // Экспорт в Excel (XLSX) - используя библиотеку SheetJS
    async exportToExcel(data, filename = 'export.xlsx', sheetName = 'Sheet1', headers = null) {
        try {
            // Проверяем наличие библиотеки
            if (typeof XLSX === 'undefined') {
                await this.loadXLSXLibrary();
            }

            const ws = XLSX.utils.json_to_sheet(data);
            const wb = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, sheetName);
            XLSX.writeFile(wb, filename);

            this.utils.showMessage(`Файл ${filename} успешно экспортирован`, 'success');
        } catch (error) {
            console.error('Export to Excel error:', error);
            const errorMsg = this.i18n ? this.i18n.t('export.excelError') : 'Ошибка при экспорте в Excel';
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    loadXLSXLibrary() {
        return new Promise((resolve, reject) => {
            if (typeof XLSX !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdn.sheetjs.com/xlsx-0.20.0/package/dist/xlsx.full.min.js';
            script.onload = () => resolve();
            script.onerror = () => reject(new Error('Не удалось загрузить библиотеку XLSX'));
            document.head.appendChild(script);
        });
    }

    // Экспорт в PDF - используя библиотеку jsPDF
    async exportToPDF(content, filename = 'export.pdf', options = {}) {
        try {
            // Проверяем наличие библиотеки
            if (typeof jsPDF === 'undefined') {
                await this.loadJSPDFLibrary();
            }

            const { orientation = 'portrait', unit = 'mm', format = 'a4', title = '' } = options;

            const doc = new jsPDF(orientation, unit, format);

            if (title) {
                doc.setFontSize(16);
                doc.text(title, 14, 20);
                doc.setFontSize(12);
            }

            // Если content - это HTML, конвертируем его
            if (typeof content === 'string' && content.includes('<')) {
                // Используем html2canvas для конвертации HTML в изображение
                if (typeof html2canvas !== 'undefined') {
                    const element = document.querySelector(content) || document.body;
                    const canvas = await html2canvas(element);
                    const imgData = canvas.toDataURL('image/png');
                    doc.addImage(imgData, 'PNG', 10, title ? 30 : 10, 190, 0);
                } else {
                    // Простой текстовый экспорт
                    doc.setFontSize(10);
                    const lines = content.replace(/<[^>]*>/g, '').split('\n');
                    let y = title ? 30 : 20;
                    lines.forEach(line => {
                        if (y > 280) {
                            doc.addPage();
                            y = 20;
                        }
                        doc.text(line.substring(0, 100), 14, y);
            y += 7;
        });
    }
} else {
                // Текстовый контент
                doc.setFontSize(10);
                const lines = String(content).split('\n');
                let y = title ? 30 : 20;
                lines.forEach(line => {
                    if (y > 280) {
                        doc.addPage();
                        y = 20;
                    }
                    doc.text(line.substring(0, 100), 14, y);
                    y += 7;
                });
            }

            doc.save(filename);
            this.utils.showMessage(`Файл ${filename} успешно экспортирован`, 'success');
        } catch (error) {
            console.error('Export to PDF error:', error);
            const errorMsg = this.i18n ? this.i18n.t('export.pdfError') : 'Ошибка при экспорте в PDF';
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    loadJSPDFLibrary() {
        return new Promise((resolve, reject) => {
            // Проверяем, загружена ли библиотека
            if ((typeof window !== 'undefined' && window.jspdf && window.jspdf.jsPDF) ||
                (typeof window !== 'undefined' && window.jsPDF) ||
                typeof jsPDF !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
            script.onload = () => {
                // Ждем немного, чтобы библиотека инициализировалась
                setTimeout(() => {
                    // Проверяем, что jsPDF доступен
                    if ((typeof window !== 'undefined' && window.jspdf && window.jspdf.jsPDF) ||
                        (typeof window !== 'undefined' && window.jsPDF) ||
                        typeof jsPDF !== 'undefined') {
                        resolve();
                    } else {
                        reject(new Error('jsPDF не инициализирован'));
                    }
                }, 100);
            };
            script.onerror = () => reject(new Error('Не удалось загрузить библиотеку jsPDF'));
            document.head.appendChild(script);
        });
    }

    // Экспорт таблицы в различные форматы
    exportTable(tableId, format = 'csv', filename = null) {
        console.log('Экспорт таблицы:', tableId, 'формат:', format);
        
        // Ищем таблицу по ID или по ID контейнера
        let table = document.getElementById(tableId);
        
        // Если не найдена, ищем таблицу внутри контейнера
        if (!table || table.tagName !== 'TABLE') {
            const container = document.getElementById(tableId);
            if (container) {
                table = container.querySelector('table');
            }
        }
        
        if (!table) {
            console.error('Таблица не найдена для ID:', tableId);
            const errorMsg = this.i18n ? this.i18n.t('export.tableNotFound') : 'Таблица не найдена для экспорта';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }
        
        console.log('Таблица найдена:', table);
        
        // Если все еще не найдена, ищем по ID tbody
        if (!table) {
            const tbody = document.getElementById(tableId);
            if (tbody && tbody.parentElement) {
                table = tbody.parentElement;
            }
        }
        
        if (!table || table.tagName !== 'TABLE') {
            this.utils.showMessage('Таблица не найдена', 'error');
            return;
        }

        const headers = [];
        const rows = [];

        // Получаем заголовки
        const headerRow = table.querySelector('thead tr');
        if (headerRow) {
            headerRow.querySelectorAll('th').forEach(th => {
                headers.push(th.textContent.trim());
            });
        }

        // Получаем данные
        table.querySelectorAll('tbody tr').forEach(tr => {
            const row = [];
            tr.querySelectorAll('td').forEach(td => {
                row.push(td.textContent.trim());
            });
            if (row.length > 0) {
                rows.push(row);
            }
        });

        // Конвертируем в объекты для экспорта
        const data = rows.map(row => {
            const obj = {};
            headers.forEach((header, index) => {
                obj[header] = row[index] || '';
            });
            return obj;
        });

        const defaultFilename = filename || `table_${new Date().toISOString().split('T')[0]}`;

        switch (format.toLowerCase()) {
            case 'csv':
                this.exportToCSV(data, `${defaultFilename}.csv`, headers);
                break;
            case 'excel':
            case 'xlsx':
                this.exportToExcel(data, `${defaultFilename}.xlsx`, 'Sheet1', headers);
                break;
            case 'pdf':
                this.exportTableToPDF(table, `${defaultFilename}.pdf`);
                break;
            default:
                const errorMsg = this.i18n ? this.i18n.t('export.unsupportedFormat') : 'Неподдерживаемый формат экспорта';
                this.utils.showMessage(errorMsg, 'error');
        }
    }

    async exportTableToPDF(table, filename) {
        try {
            console.log('Начинаем экспорт в PDF, таблица:', table);
            
            // Загружаем библиотеки, если нужно
            if (typeof jsPDF === 'undefined' && (!window.jsPDF)) {
                console.log('Загружаем jsPDF...');
                await this.loadJSPDFLibrary();
            }

            // Ждем загрузки html2canvas
            if (typeof html2canvas === 'undefined') {
                console.log('Загружаем html2canvas...');
                await new Promise((resolve) => {
                    const script = document.createElement('script');
                    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
                    script.onload = () => {
                        console.log('html2canvas загружен');
                        resolve();
                    };
                    script.onerror = () => {
                        console.warn('html2canvas не загружен, используем текстовый экспорт');
                        resolve();
                    };
                    document.head.appendChild(script);
                });
            }

            // Определяем правильный способ доступа к jsPDF
            // jsPDF UMD может быть доступен как window.jsPDF.jsPDF или просто jsPDF
            let jsPDFClass = null;
            
            // Проверяем различные способы доступа к jsPDF
            if (typeof window !== 'undefined' && window.jspdf && window.jspdf.jsPDF) {
                // UMD модуль через window.jspdf.jsPDF
                jsPDFClass = window.jspdf.jsPDF;
            } else if (typeof window !== 'undefined' && window.jsPDF && window.jsPDF.jsPDF) {
                // Альтернативный способ
                jsPDFClass = window.jsPDF.jsPDF;
            } else if (typeof jsPDF !== 'undefined') {
                jsPDFClass = jsPDF.jsPDF || jsPDF;
            } else if (typeof window !== 'undefined' && window.jsPDF) {
                jsPDFClass = window.jsPDF;
            }
            
            if (!jsPDFClass) {
                console.error('jsPDF не доступен. Проверяем глобальные объекты...');
                console.log('window.jspdf:', window.jspdf);
                console.log('window.jsPDF:', window.jsPDF);
                console.log('typeof jsPDF:', typeof jsPDF);
                throw new Error('jsPDF не доступен. Убедитесь, что библиотека загружена.');
            }

            console.log('jsPDF найден:', typeof jsPDFClass);

            const doc = new jsPDFClass('landscape', 'mm', 'a4');
            // Заголовок не добавляем

            // Конвертируем таблицу в изображение
            if (typeof html2canvas !== 'undefined') {
                try {
                    console.log('Пытаемся создать canvas из таблицы...');
                    const canvas = await html2canvas(table, {
                        scale: 2,
                        useCORS: true,
                        logging: false,
                        backgroundColor: '#ffffff'
                    });
                    console.log('Canvas создан, размеры:', canvas.width, 'x', canvas.height);
                    
                    const imgData = canvas.toDataURL('image/png');
                    const imgWidth = 280;
                    const pageHeight = 200;
                    const imgHeight = (canvas.height * imgWidth) / canvas.width;
                    let heightLeft = imgHeight;
                    let position = 0;

                    doc.addImage(imgData, 'PNG', 10, 30, imgWidth, imgHeight);
                    heightLeft -= pageHeight;

                    while (heightLeft >= 0) {
                        position = heightLeft - imgHeight;
                        doc.addPage();
                        doc.addImage(imgData, 'PNG', 10, position, imgWidth, imgHeight);
                        heightLeft -= pageHeight;
                    }
                    console.log('PDF создан с изображением');
                } catch (canvasError) {
                    console.warn('Ошибка при создании canvas, используем текстовый экспорт:', canvasError);
                    this.exportTableToPDFText(doc, table);
                }
            } else {
                // Простой текстовый экспорт
                console.log('html2canvas недоступен, используем текстовый экспорт');
                this.exportTableToPDFText(doc, table);
            }

            doc.save(filename);
            console.log('PDF файл сохранен:', filename);
            this.utils.showMessage(`Файл ${filename} успешно экспортирован`, 'success');
        } catch (error) {
            console.error('Export table to PDF error:', error);
            console.error('Stack:', error.stack);
            this.utils.showMessage('Ошибка при экспорте таблицы в PDF: ' + error.message, 'error');
        }
    }

    exportTableToPDFText(doc, table) {
        console.log('Экспортируем таблицу в текстовый формат PDF');
        
        try {
            doc.setFontSize(10);
            const headers = [];
            const headerRow = table.querySelector('thead tr');
            
            if (headerRow) {
                headerRow.querySelectorAll('th').forEach(th => {
                    headers.push(th.textContent.trim());
                });
            }

            if (headers.length === 0) {
                console.warn('Заголовки таблицы не найдены');
                doc.text('Таблица пуста или не найдена', 14, 30);
                return;
            }

            let y = 30;
            const pageWidth = 280; // landscape A4 width in mm
            const colWidth = (pageWidth - 28) / headers.length; // делим ширину на количество колонок
            
            // Заголовки
            doc.setFontSize(12);
            try {
                doc.setFont('helvetica', 'bold');
            } catch (e) {
                // Если setFont не поддерживает второй параметр, используем другой способ
                doc.setFontSize(12);
            }
            
            headers.forEach((header, index) => {
                const x = 14 + (index * colWidth);
                doc.text(header.substring(0, 25), x, y);
            });
            y += 10;
            
            try {
                doc.setFont('helvetica', 'normal');
            } catch (e) {
                doc.setFontSize(10);
            }
            doc.setFontSize(10);

            // Данные
            const rows = table.querySelectorAll('tbody tr');
            if (rows.length === 0) {
                doc.text('Нет данных для отображения', 14, y);
                return;
            }

            rows.forEach(tr => {
                if (y > 280) {
                    doc.addPage();
                    y = 20;
                }
                const row = [];
                tr.querySelectorAll('td').forEach(td => {
                    row.push(td.textContent.trim());
                });
                
                row.forEach((cell, index) => {
                    const x = 14 + (index * colWidth);
                    doc.text(cell.substring(0, 25), x, y);
                });
                y += 7;
            });
            
            console.log('Текстовый PDF создан успешно');
        } catch (error) {
            console.error('Ошибка при создании текстового PDF:', error);
            doc.text('Ошибка при экспорте данных', 14, 30);
        }
    }

    async exportReportToPDF(containerId, tableId, chartId, filename) {
        try {
            console.log('Начинаем экспорт отчета в PDF:', { containerId, tableId, chartId, filename });
            
            // Загружаем библиотеки, если нужно
            if (typeof jsPDF === 'undefined' && (!window.jsPDF)) {
                console.log('Загружаем jsPDF...');
                await this.loadJSPDFLibrary();
            }

            // Ждем загрузки html2canvas
            if (typeof html2canvas === 'undefined') {
                console.log('Загружаем html2canvas...');
                await new Promise((resolve) => {
                    const script = document.createElement('script');
                    script.src = 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js';
                    script.onload = () => {
                        console.log('html2canvas загружен');
                        resolve();
                    };
                    script.onerror = () => {
                        console.warn('html2canvas не загружен');
                        resolve();
                    };
                    document.head.appendChild(script);
                });
            }

            // Определяем правильный способ доступа к jsPDF
            let jsPDFClass = null;
            if (typeof window !== 'undefined' && window.jspdf && window.jspdf.jsPDF) {
                jsPDFClass = window.jspdf.jsPDF;
            } else if (typeof window !== 'undefined' && window.jsPDF && window.jsPDF.jsPDF) {
                jsPDFClass = window.jsPDF.jsPDF;
            } else if (typeof jsPDF !== 'undefined') {
                jsPDFClass = jsPDF.jsPDF || jsPDF;
            } else if (typeof window !== 'undefined' && window.jsPDF) {
                jsPDFClass = window.jsPDF;
            }
            
            if (!jsPDFClass) {
                throw new Error('jsPDF не доступен');
            }

            const doc = new jsPDFClass('landscape', 'mm', 'a4');
            let yPosition = 10;

            // Получаем контейнер отчета
            const container = document.getElementById(containerId);
            if (!container) {
                throw new Error('Контейнер отчета не найден');
            }

            // Заголовок отчета не добавляем - начинаем сразу с графика

            // Временно скрываем кнопки экспорта
            const reportActions = container.querySelector('.report-actions');
            const originalDisplay = reportActions ? reportActions.style.display : '';
            if (reportActions) {
                reportActions.style.display = 'none';
            }

            // Экспортируем график, если он есть
            const chartCanvas = document.getElementById(chartId);
            if (chartCanvas && typeof html2canvas !== 'undefined') {
                try {
                    const chartContainer = chartCanvas.closest('.chart-container');
                    if (chartContainer) {
                        // Конвертируем график в изображение
                        const chartCanvasImg = await html2canvas(chartContainer, {
                            scale: 2,
                            useCORS: true,
                            logging: false,
                            backgroundColor: '#ffffff'
                        });
                        
                        const chartImgData = chartCanvasImg.toDataURL('image/png');
                        const chartImgWidth = 270;
                        const chartImgHeight = (chartCanvasImg.height * chartImgWidth) / chartCanvasImg.width;
                        
                        // Проверяем, помещается ли график на страницу
                        if (yPosition + chartImgHeight > 190) {
                            doc.addPage();
                            yPosition = 20;
                        }
                        
                        doc.addImage(chartImgData, 'PNG', 14, yPosition, chartImgWidth, chartImgHeight);
                        yPosition += chartImgHeight + 10;
                    }
                } catch (chartError) {
                    console.warn('Ошибка при экспорте графика:', chartError);
                }
            }

            // Экспортируем таблицу
            const table = document.getElementById(tableId);
            if (table && typeof html2canvas !== 'undefined') {
                try {
                    // Временно скрываем колонку "Действия"
                    let actionsColumnIndex = -1;
                    const headerRow = table.querySelector('thead tr');
                    if (headerRow) {
                        const headers = headerRow.querySelectorAll('th');
                        headers.forEach((th, index) => {
                            const text = th.textContent.trim().toLowerCase();
                            if (text.includes('действия') || text.includes('actions')) {
                                actionsColumnIndex = index;
                                th.style.display = 'none';
                            }
                        });
                        
                        // Скрываем колонку в tbody
                        if (actionsColumnIndex >= 0) {
                            table.querySelectorAll('tbody tr').forEach(tr => {
                                const tds = tr.querySelectorAll('td');
                                if (tds[actionsColumnIndex]) {
                                    tds[actionsColumnIndex].style.display = 'none';
                                }
                            });
                        }
                    }

                    // Конвертируем таблицу в изображение
                    const tableCanvas = await html2canvas(table, {
                        scale: 2,
                        useCORS: true,
                        logging: false,
                        backgroundColor: '#ffffff'
                    });
                    
                    const tableImgData = tableCanvas.toDataURL('image/png');
                    const tableImgWidth = 270;
                    const tableImgHeight = (tableCanvas.height * tableImgWidth) / tableCanvas.width;
                    
                    // Проверяем, помещается ли таблица на страницу
                    if (yPosition + tableImgHeight > 190) {
                        doc.addPage();
                        yPosition = 20;
                    }
                    
                    doc.addImage(tableImgData, 'PNG', 14, yPosition, tableImgWidth, tableImgHeight);
                    
                    // Восстанавливаем отображение колонки "Действия"
                    if (actionsColumnIndex >= 0 && headerRow) {
                        const headers = headerRow.querySelectorAll('th');
                        if (headers[actionsColumnIndex]) {
                            headers[actionsColumnIndex].style.display = '';
                        }
                        table.querySelectorAll('tbody tr').forEach(tr => {
                            const tds = tr.querySelectorAll('td');
                            if (tds[actionsColumnIndex]) {
                                tds[actionsColumnIndex].style.display = '';
                            }
                        });
                    }
                } catch (tableError) {
                    console.warn('Ошибка при экспорте таблицы:', tableError);
                }
            }

            // Восстанавливаем кнопки экспорта
            if (reportActions) {
                reportActions.style.display = originalDisplay;
            }

            doc.save(`${filename}.pdf`);
            const successMsg = this.i18n ? 
                `${this.i18n.t('export.success')}: ${filename}.pdf` : 
                `Файл ${filename}.pdf успешно экспортирован`;
            this.utils.showMessage(successMsg, 'success');
        } catch (error) {
            console.error('Export report to PDF error:', error);
            const errorMsg = this.i18n ? 
                `${this.i18n.t('export.pdfError')}: ${error.message}` : 
                'Ошибка при экспорте отчета в PDF: ' + error.message;
            this.utils.showMessage(errorMsg, 'error');
        }
    }
}

