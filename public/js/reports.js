/**
 * Reports Module - отчеты и аналитика
 */
class ReportsManager {
    constructor(api, auth, utils, chartsManager, exportManager, errorHandler, i18n) {
        this.api = api;
        this.auth = auth;
        this.utils = utils;
        this.chartsManager = chartsManager;
        this.exportManager = exportManager;
        this.errorHandler = errorHandler;
        this.i18n = i18n;
    }

    async loadReports() {
        await this.loadMovementReport();
        await this.loadTurnoverReport();
        await this.loadReplenishmentOrders();
        // Загружаем отчет по пользователям только для админа
        if (this.auth.isAdmin()) {
            await this.loadUsersReport();
        }
    }

    async loadMovementReport() {
        try {
            // Получаем даты из формы или используем значения по умолчанию
            const startDateInput = document.getElementById('start_date');
            const endDateInput = document.getElementById('end_date');
            
            let startDate, endDate;
            
            if (startDateInput && startDateInput.value) {
                startDate = startDateInput.value;
            } else {
                const defaultStartDate = new Date();
                defaultStartDate.setMonth(defaultStartDate.getMonth() - 1);
                startDate = defaultStartDate.toISOString().split('T')[0];
            }
            
            if (endDateInput && endDateInput.value) {
                endDate = endDateInput.value;
            } else {
                endDate = new Date().toISOString().split('T')[0];
            }

            console.log('Загрузка отчета по движениям:', { startDate, endDate });

            const report = await this.api.fetchAPI(
                `/warehouse/report/movements?start_date=${startDate}&end_date=${endDate}`
            );

            console.log('Отчет загружен:', report);
            this.renderMovementReport(report);
            // Ждем, чтобы таблица отрендерилась перед созданием графика
            await new Promise(resolve => setTimeout(resolve, 100));
            await this.renderMovementChart(report);
        } catch (error) {
            console.error('Ошибка загрузки отчета:', error);
            this.errorHandler.handleAPIError(error, 'Ошибка загрузки отчета по движениям');
        }
    }

    renderMovementReport(report) {
        const tbody = document.getElementById('movementReportTable');
        if (!tbody) return;

        if (!report || report.length === 0) {
            const noDataText = this.i18n ? this.i18n.t('reports.noData') : 'Нет данных для отображения';
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">${noDataText}</td></tr>`;
            return;
        }

        tbody.innerHTML = report.map(item => `
            <tr>
                <td>${item.product_name}</td>
                <td>${item.sku}</td>
                <td>${item.category_name}</td>
                <td>${item.total_incoming}</td>
                <td>${item.total_outgoing}</td>
                <td>${item.total_operations}</td>
            </tr>
        `).join('');
    }

    async renderMovementChart(report) {
        console.log('renderMovementChart вызван с данными:', report);
        
        if (!report || report.length === 0) {
            console.log('No data for movement chart');
            const canvas = document.getElementById('movementChart');
            if (canvas) {
                const ctx = canvas.getContext('2d');
                ctx.clearRect(0, 0, canvas.width, canvas.height);
                ctx.font = '16px Arial';
                ctx.fillStyle = '#999';
                ctx.textAlign = 'center';
                ctx.fillText('Нет данных для отображения', canvas.width / 2, canvas.height / 2);
            }
            return;
        }

        // Ждем немного, чтобы убедиться, что canvas отрендерен
        await new Promise(resolve => setTimeout(resolve, 500));

        const canvas = document.getElementById('movementChart');
        if (!canvas) {
            console.error('movementChart canvas not found');
            return;
        }

        console.log('Canvas найден:', canvas);

        // Подготавливаем данные для графика
        const labels = report.slice(0, 10).map(item => item.product_name || 'Без названия');
        const incomingData = report.slice(0, 10).map(item => {
            const value = parseInt(item.total_incoming) || 0;
            return isNaN(value) ? 0 : value;
        });
        const outgoingData = report.slice(0, 10).map(item => {
            const value = parseInt(item.total_outgoing) || 0;
            return isNaN(value) ? 0 : value;
        });

        console.log('Данные для графика:', { labels, incomingData, outgoingData });

        // Проверяем, есть ли хотя бы одно ненулевое значение
        const hasData = incomingData.some(v => v > 0) || outgoingData.some(v => v > 0);
        
        if (!hasData && labels.length > 0) {
            console.log('Все значения равны 0, но отображаем график с нулевыми значениями');
        }

        const chartData = {
            labels: labels,
            datasets: [
                {
                    label: this.i18n ? this.i18n.t('reports.incoming') : 'Приход',
                    data: incomingData,
                    backgroundColor: 'rgba(39, 174, 96, 0.6)',
                    borderColor: 'rgba(39, 174, 96, 1)',
                    borderWidth: 2,
                    minBarLength: 3 // Минимальная высота столбца для видимости
                },
                {
                    label: this.i18n ? this.i18n.t('reports.outgoing') : 'Расход',
                    data: outgoingData,
                    backgroundColor: 'rgba(231, 76, 60, 0.6)',
                    borderColor: 'rgba(231, 76, 60, 1)',
                    borderWidth: 2,
                    minBarLength: 3
                }
            ]
        };

        const result = await this.chartsManager.createBarChart('movementChart', chartData, {
            plugins: {
                title: {
                    display: true,
                    text: this.i18n ? this.i18n.t('reports.chartTitle') : 'Движение товаров (топ 10)',
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                },
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        usePointStyle: true,
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    enabled: true,
                    mode: 'index',
                    intersect: false
                }
            },
            scales: {
                x: {
                    stacked: false,
                    grid: {
                        display: false
                    },
                    ticks: {
                        maxRotation: 45,
                        minRotation: 0,
                        font: {
                            size: 11
                        }
                    }
                },
                y: {
                    beginAtZero: true,
                    stacked: false,
                    ticks: {
                        stepSize: 1,
                        precision: 0,
                        font: {
                            size: 11
                        }
                    },
                    grid: {
                        color: 'rgba(0, 0, 0, 0.05)'
                    }
                }
            },
            interaction: {
                mode: 'index',
                intersect: false
            }
        });

        if (!result) {
            console.error('Не удалось создать график движения товаров');
        } else {
            console.log('График успешно создан');
            // Принудительно обновляем график после небольшой задержки
            setTimeout(() => {
                if (result && typeof result.update === 'function') {
                    result.update('active');
                }
            }, 100);
        }
    }

    async loadTurnoverReport() {
        try {
            const analysis = await this.api.fetchAPI('/warehouse/report/turnover');
            this.renderTurnoverReport(analysis);
            this.renderTurnoverChart(analysis);
        } catch (error) {
            this.errorHandler.handleAPIError(error, 'Ошибка загрузки отчета по оборачиваемости');
        }
    }

    renderTurnoverReport(analysis) {
        const tbody = document.getElementById('turnoverReportTable');
        if (!tbody) return;

        if (!analysis || analysis.length === 0) {
            const noDataText = this.i18n ? this.i18n.t('reports.noData') : 'Нет данных для отображения';
            tbody.innerHTML = `<tr><td colspan="7" style="text-align: center;">${noDataText}</td></tr>`;
            return;
        }

        tbody.innerHTML = analysis.map(item => `
            <tr>
                <td>${item.name}</td>
                <td>${item.sku}</td>
                <td>${item.category_name}</td>
                <td>${item.quantity}</td>
                <td>${item.total_sold || 0}</td>
                <td>${this.utils.formatCurrency(item.turnover_value || 0)}</td>
                <td>${item.operation_count}</td>
            </tr>
        `).join('');
    }

    async renderTurnoverChart(analysis) {
        if (!analysis || analysis.length === 0) {
            console.log('No data for turnover chart');
            return;
        }

        // Ждем немного, чтобы убедиться, что canvas отрендерен
        await new Promise(resolve => setTimeout(resolve, 300));

        const canvas = document.getElementById('turnoverChart');
        if (!canvas) {
            console.error('turnoverChart canvas not found');
            return;
        }

        // Проверяем, загружен ли Chart.js
        if (typeof Chart === 'undefined') {
            console.error('Chart.js is not loaded');
            return;
        }

        // Подготавливаем данные для графика
        const labels = analysis.slice(0, 10).map(item => item.name || 'Без названия');
        const turnoverData = analysis.slice(0, 10).map(item => parseFloat(item.turnover_value) || 0);

        const chartData = {
            labels: labels,
            datasets: [{
                label: this.i18n ? `${this.i18n.t('reports.turnover')} (руб.)` : 'Оборот (руб.)',
                data: turnoverData,
                backgroundColor: 'rgba(255, 179, 0, 0.6)',
                borderColor: 'rgba(255, 179, 0, 1)',
                borderWidth: 2
            }]
        };

        await this.chartsManager.createBarChart('turnoverChart', chartData, {
            plugins: {
                title: {
                    display: true,
                    text: this.i18n ? this.i18n.t('reports.turnoverChartTitle') : 'Оборачиваемость товаров (топ 10)',
                    font: {
                        size: 16
                    }
                },
                legend: {
                    display: true,
                    position: 'top'
                }
            },
            scales: {
                y: {
                    beginAtZero: true
                }
            }
        });
    }

    async loadReplenishmentOrders() {
        try {
            const orders = await this.api.fetchAPI('/warehouse/replenishment-orders');
            this.renderReplenishmentOrders(orders);
            this.renderReplenishmentChart(orders);
        } catch (error) {
            this.errorHandler.handleAPIError(error, 'Ошибка загрузки заказов на пополнение');
        }
    }

    renderReplenishmentOrders(orders) {
        const tbody = document.getElementById('replenishmentTable');
        if (!tbody) return;

        if (!orders || orders.length === 0) {
            const noDataText = this.i18n ? this.i18n.t('reports.noData') : 'Нет товаров, требующих пополнения';
            tbody.innerHTML = `<tr><td colspan="6" style="text-align: center;">${noDataText}</td></tr>`;
            return;
        }

        const createOrderText = this.i18n ? this.i18n.t('reports.createOrder') : 'Создать заказ';
        const notSpecifiedText = this.i18n ? '-' : 'Не указан';

        tbody.innerHTML = orders.map(order => `
            <tr>
                <td>${order.product_name}</td>
                <td>${order.sku}</td>
                <td>${order.current_quantity} / ${order.min_quantity}</td>
                <td>${order.required_quantity}</td>
                <td>${order.supplier || notSpecifiedText}</td>
                <td>
                    <button onclick="warehouseApp.createReplenishmentOrder(${order.product_id}, ${order.required_quantity})" 
                            class="btn btn-success">${createOrderText}</button>
                </td>
            </tr>
        `).join('');
    }

    async renderReplenishmentChart(orders) {
        if (!orders || orders.length === 0) {
            console.log('No data for replenishment chart');
            return;
        }

        // Ждем немного, чтобы убедиться, что canvas отрендерен
        await new Promise(resolve => setTimeout(resolve, 300));

        const canvas = document.getElementById('replenishmentChart');
        if (!canvas) {
            console.error('replenishmentChart canvas not found');
            return;
        }

        // Проверяем, загружен ли Chart.js
        if (typeof Chart === 'undefined') {
            console.error('Chart.js is not loaded');
            return;
        }

        // Подготавливаем данные для графика
        const labels = orders.map(order => order.product_name || 'Без названия');
        const requiredData = orders.map(order => parseInt(order.required_quantity) || 0);

        const chartData = {
            labels: labels,
            datasets: [{
                label: this.i18n ? this.i18n.t('reports.required') : 'Требуется пополнения',
                data: requiredData,
                backgroundColor: [
                    'rgba(255, 99, 132, 0.6)',
                    'rgba(54, 162, 235, 0.6)',
                    'rgba(255, 206, 86, 0.6)',
                    'rgba(75, 192, 192, 0.6)',
                    'rgba(153, 102, 255, 0.6)',
                    'rgba(255, 159, 64, 0.6)'
                ],
                borderWidth: 2
            }]
        };

        await this.chartsManager.createDoughnutChart('replenishmentChart', chartData, {
            plugins: {
                title: {
                    display: true,
                    text: this.i18n ? this.i18n.t('reports.replenishmentChartTitle') : 'Требуется пополнения',
                    font: {
                        size: 16
                    }
                },
                legend: {
                    display: true,
                    position: 'right'
                }
            }
        });
    }

    exportReport(reportType, format) {
        try {
            let containerId, tableId, chartId, filename;
            
            switch (reportType) {
                case 'movements':
                    containerId = 'movementReport';
                    tableId = 'movementReportTableContainer';
                    chartId = 'movementChart';
                    filename = `movement_report_${new Date().toISOString().split('T')[0]}`;
                    break;
                case 'turnover':
                    containerId = 'turnoverReport';
                    tableId = 'turnoverReportTableContainer';
                    chartId = 'turnoverChart';
                    filename = `turnover_report_${new Date().toISOString().split('T')[0]}`;
                    break;
                case 'replenishment':
                    containerId = 'replenishmentReport';
                    tableId = 'replenishmentTableContainer';
                    chartId = 'replenishmentChart';
                    filename = `replenishment_report_${new Date().toISOString().split('T')[0]}`;
                    break;
                case 'users':
                    containerId = 'usersReport';
                    tableId = 'usersReportTableContainer';
                    chartId = 'usersChart';
                    filename = `users_report_${new Date().toISOString().split('T')[0]}`;
                    break;
            default:
                const errorMsg = this.i18n ? this.i18n.t('reports.unknownType') : 'Неизвестный тип отчета';
                this.utils.showMessage(errorMsg, 'error');
                return;
            }

            if (format === 'pdf') {
                // Для PDF экспортируем весь контейнер с графиком и таблицей
                this.exportManager.exportReportToPDF(containerId, tableId, chartId, filename);
            } else {
                // Для CSV и Excel экспортируем только таблицу
                this.exportManager.exportTable(tableId, format, filename);
            }
        } catch (error) {
            this.errorHandler.handleError(error, 'error');
        }
    }

    async loadUsersReport() {
        try {
            console.log('Загрузка статистики по пользователям');

            const report = await this.api.fetchAPI('/reports/users');

            console.log('Статистика по пользователям загружена:', report);
            this.renderUsersReport(report);
            // Ждем, чтобы таблица отрендерилась перед созданием графика
            await new Promise(resolve => setTimeout(resolve, 100));
            await this.renderUsersChart(report);
        } catch (error) {
            console.error('Ошибка загрузки статистики по пользователям:', error);
            this.errorHandler.handleAPIError(error, 'Ошибка загрузки статистики по пользователям');
        }
    }

    renderUsersReport(report) {
        const tbody = document.getElementById('usersReportTable');
        if (!tbody) return;

        if (!report || report.length === 0) {
            const noDataText = this.i18n ? this.i18n.t('reports.noData') : 'Нет данных для отображения';
            tbody.innerHTML = `<tr><td colspan="4" style="text-align: center;">${noDataText}</td></tr>`;
            return;
        }

        const roleLabels = {
            'admin': this.i18n ? this.i18n.t('role.admin') : 'Администратор',
            'manager': this.i18n ? this.i18n.t('role.manager') : 'Менеджер',
            'worker': this.i18n ? this.i18n.t('role.worker') : 'Работник'
        };

        tbody.innerHTML = report.map(stat => {
            const roleName = roleLabels[stat.role] || stat.role;
            const totalUsers = parseInt(stat.total_users) || 0;
            const activeUsers = parseInt(stat.active_users) || 0;
            const inactiveUsers = parseInt(stat.inactive_users) || 0;

            return `
                <tr>
                    <td>${roleName}</td>
                    <td>${totalUsers}</td>
                    <td>${activeUsers}</td>
                    <td>${inactiveUsers}</td>
                </tr>
            `;
        }).join('');
    }

    async renderUsersChart(report) {
        if (!report || report.length === 0) {
            console.log('Нет данных для графика пользователей');
            return;
        }

        const canvas = document.getElementById('usersChart');
        if (!canvas) {
            console.error('Canvas для графика пользователей не найден');
            return;
        }

        const roleLabels = {
            'admin': this.i18n ? this.i18n.t('role.admin') : 'Администратор',
            'manager': this.i18n ? this.i18n.t('role.manager') : 'Менеджер',
            'worker': this.i18n ? this.i18n.t('role.worker') : 'Работник'
        };

        // Подготовка данных для кругового графика
        const labels = report.map(stat => roleLabels[stat.role] || stat.role);
        const totalUsers = report.map(stat => parseInt(stat.total_users) || 0);

        const chartTitle = this.i18n ? this.i18n.t('reports.usersStats') : 'Статистика пользователей по ролям';

        // Цвета для каждой роли
        const colors = [
            'rgba(54, 162, 235, 0.8)',   // Синий для админа
            'rgba(39, 174, 96, 0.8)',    // Зеленый для менеджера
            'rgba(255, 179, 0, 0.8)',    // Желтый для работника
            'rgba(231, 76, 60, 0.8)',    // Красный (резерв)
            'rgba(155, 89, 182, 0.8)'    // Фиолетовый (резерв)
        ];

        const borderColors = [
            'rgba(54, 162, 235, 1)',
            'rgba(39, 174, 96, 1)',
            'rgba(255, 179, 0, 1)',
            'rgba(231, 76, 60, 1)',
            'rgba(155, 89, 182, 1)'
        ];

        const result = await this.chartsManager.createDoughnutChart('usersChart', {
            labels: labels,
            datasets: [{
                label: this.i18n ? this.i18n.t('reports.totalUsers') : 'Всего пользователей',
                data: totalUsers,
                backgroundColor: colors.slice(0, labels.length),
                borderColor: borderColors.slice(0, labels.length),
                borderWidth: 2
            }]
        }, {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                title: {
                    display: true,
                    text: chartTitle,
                    font: {
                        size: 16,
                        weight: 'bold'
                    },
                    padding: {
                        top: 10,
                        bottom: 20
                    }
                },
                legend: {
                    display: true,
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const total = context.dataset.data.reduce((a, b) => a + b, 0);
                            const percentage = total > 0 ? ((value / total) * 100).toFixed(1) : 0;
                            return `${label}: ${value} (${percentage}%)`;
                        }
                    }
                }
            }
        });

        if (!result) {
            console.error('Не удалось создать график статистики пользователей');
        } else {
            console.log('График статистики пользователей успешно создан');
        }
    }
}

