/**
 * Charts Manager - управление графиками и визуализацией данных
 */
class ChartsManager {
    constructor() {
        this.charts = new Map();
        this.initChartJS();
    }

    initChartJS() {
        // Проверяем, загружена ли библиотека Chart.js
        if (typeof Chart === 'undefined') {
            console.warn('Chart.js не загружен. Загружаем...');
            this.loadChartJS();
        } else {
            console.log('Chart.js уже загружен');
        }
    }

    loadChartJS() {
        return new Promise((resolve, reject) => {
            if (typeof Chart !== 'undefined') {
                resolve();
                return;
            }

            const script = document.createElement('script');
            script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
            script.onload = () => {
                console.log('Chart.js загружен');
                resolve();
            };
            script.onerror = () => {
                console.error('Не удалось загрузить Chart.js');
                reject(new Error('Не удалось загрузить Chart.js'));
            };
            document.head.appendChild(script);
        });
    }

    createLineChart(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`Canvas с id "${canvasId}" не найден`);
            return null;
        }

        const ctx = canvas.getContext('2d');
        
        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    enabled: true
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        };

        const config = {
            type: 'line',
            data: data,
            options: { ...defaultOptions, ...options }
        };

        // Удаляем предыдущий график, если существует
        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        const chart = new Chart(ctx, config);
        this.charts.set(canvasId, chart);
        return chart;
    }

    async createBarChart(canvasId, data, options = {}) {
        // Убеждаемся, что Chart.js загружен
        // Chart.js UMD может быть доступен через window.Chart или просто Chart
        let ChartClass = null;
        
        // Проверяем различные способы доступа к Chart.js
        if (typeof Chart !== 'undefined') {
            ChartClass = Chart;
        } else if (typeof window !== 'undefined' && window.Chart) {
            ChartClass = window.Chart;
        } else if (typeof globalThis !== 'undefined' && globalThis.Chart) {
            ChartClass = globalThis.Chart;
        }
        
        if (!ChartClass) {
            console.warn('Chart.js не найден, пытаемся загрузить...');
            try {
                await this.loadChartJS();
                // Ждем немного, чтобы Chart.js точно загрузился
                await new Promise(resolve => setTimeout(resolve, 200));
                
                // Повторно проверяем доступность
                if (typeof Chart !== 'undefined') {
                    ChartClass = Chart;
                } else if (typeof window !== 'undefined' && window.Chart) {
                    ChartClass = window.Chart;
                }
            } catch (error) {
                console.error('Не удалось загрузить Chart.js:', error);
                return null;
            }
        }

        if (!ChartClass) {
            console.error('Chart.js не доступен после загрузки. Проверьте, что библиотека загружена в HTML.');
            console.error('Доступные глобальные объекты:', Object.keys(window).filter(k => k.toLowerCase().includes('chart')));
            return null;
        }
        
        console.log('Chart.js найден:', typeof ChartClass, ChartClass);

        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`Canvas с id "${canvasId}" не найден`);
            return null;
        }

        // Убеждаемся, что canvas имеет размеры
        const container = canvas.parentElement;
        if (container) {
            const containerWidth = container.clientWidth || container.offsetWidth || 800;
            const containerHeight = container.clientHeight || container.offsetHeight || 400;
            
            // Устанавливаем размеры canvas, если они не установлены
            if (canvas.width === 0 || canvas.height === 0) {
                canvas.width = containerWidth - 40; // минус padding
                canvas.height = containerHeight - 40;
            }
            
            console.log('Canvas размеры установлены:', canvas.width, 'x', canvas.height);
        }

        const ctx = canvas.getContext('2d');
        if (!ctx) {
            console.error(`Не удалось получить контекст canvas для "${canvasId}"`);
            return null;
        }
        
        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 2,
            plugins: {
                legend: {
                    display: true,
                    position: 'top'
                },
                tooltip: {
                    enabled: true,
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    display: true,
                    grid: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    display: true,
                    grid: {
                        display: true,
                        color: 'rgba(0, 0, 0, 0.05)'
                    }
                }
            },
            animation: {
                duration: 1000,
                easing: 'easeOutQuart'
            }
        };

        const config = {
            type: 'bar',
            data: data,
            options: { ...defaultOptions, ...options }
        };

        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        try {
            console.log('Создаю график для', canvasId);
            console.log('Данные:', JSON.stringify(data, null, 2));
            console.log('ChartClass доступен:', typeof ChartClass);
            console.log('Canvas размеры:', canvas.width, 'x', canvas.height);
            
            const chart = new ChartClass(ctx, config);
            this.charts.set(canvasId, chart);
            console.log('График успешно создан для', canvasId);
            
            // Принудительно обновляем график
            chart.update();
            return chart;
        } catch (error) {
            console.error('Ошибка при создании графика:', error);
            console.error('Stack:', error.stack);
            console.error('ChartClass:', ChartClass);
            console.error('Config:', config);
            return null;
        }
    }

    createPieChart(canvasId, data, options = {}) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`Canvas с id "${canvasId}" не найден`);
            return null;
        }

        const ctx = canvas.getContext('2d');
        
        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'right'
                },
                tooltip: {
                    enabled: true
                }
            }
        };

        const config = {
            type: 'pie',
            data: data,
            options: { ...defaultOptions, ...options }
        };

        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        const chart = new Chart(ctx, config);
        this.charts.set(canvasId, chart);
        return chart;
    }

    async createDoughnutChart(canvasId, data, options = {}) {
        // Убеждаемся, что Chart.js загружен
        if (typeof Chart === 'undefined') {
            try {
                await this.loadChartJS();
            } catch (error) {
                console.error('Не удалось загрузить Chart.js:', error);
                return null;
            }
        }

        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`Canvas с id "${canvasId}" не найден`);
            return null;
        }

        const ctx = canvas.getContext('2d');
        
        const defaultOptions = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    display: true,
                    position: 'right'
                },
                tooltip: {
                    enabled: true
                }
            }
        };

        const config = {
            type: 'doughnut',
            data: data,
            options: { ...defaultOptions, ...options }
        };

        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
        }

        try {
            const chart = new Chart(ctx, config);
            this.charts.set(canvasId, chart);
            return chart;
        } catch (error) {
            console.error('Ошибка при создании графика:', error);
            return null;
        }
    }

    destroyChart(canvasId) {
        if (this.charts.has(canvasId)) {
            this.charts.get(canvasId).destroy();
            this.charts.delete(canvasId);
        }
    }

    destroyAllCharts() {
        this.charts.forEach((chart, id) => {
            chart.destroy();
        });
        this.charts.clear();
    }

    exportChartAsImage(canvasId, filename = 'chart.png') {
        const canvas = document.getElementById(canvasId);
        if (!canvas) {
            console.error(`Canvas с id "${canvasId}" не найден`);
            return;
        }

        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }
}

