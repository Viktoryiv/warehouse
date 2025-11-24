/**
 * Dashboard Module - дашборд и статистика
 */
class DashboardManager {
    constructor(api, auth, utils, i18n) {
        this.api = api;
        this.auth = auth;
        this.utils = utils;
        this.i18n = i18n;
        this.stats = {};
    }

    async loadStats() {
        this.stats = await this.api.fetchAPI('/warehouse/stats') || {};
        this.updateDashboard();
        return this.stats;
    }

    updateDashboard() {
        document.getElementById('totalProducts').textContent = this.stats.totalProducts || 0;
        document.getElementById('totalItems').textContent = this.stats.totalItems || 0;
        document.getElementById('lowStockCount').textContent = this.stats.lowStockCount || 0;
        document.getElementById('totalValue').textContent = this.utils.formatCurrency(this.stats.totalValue || 0);
    }

    async loadLowStock() {
        try {
            console.log('Loading low stock products...');
            const products = await this.api.fetchAPI('/warehouse/low-stock');
            console.log('Low stock products received:', products);
            
            if (!products || products.length === 0) {
                console.log('No low stock products found');
                this.renderLowStock([]);
                return;
            }
            
            this.renderLowStock(products);
        } catch (error) {
            console.error('Error loading low stock:', error);
            const errorMsg = this.i18n ? this.i18n.t('dashboard.lowStockError') : 'Ошибка при загрузке товаров с низким запасом';
            this.utils.showMessage(errorMsg, 'error');
        }
    }

    renderLowStock(products) {
        const tbody = document.getElementById('lowStockTable');
        if (!tbody) {
            console.log('lowStockTable element not found');
            return;
        }

        console.log('Rendering low stock products:', products);

        if (!products || products.length === 0) {
            const noDataText = this.i18n ? this.i18n.t('dashboard.noLowStock') : 'Нет товаров с низким запасом';
            tbody.innerHTML = `<tr><td colspan="8" style="text-align: center;">${noDataText}</td></tr>`;
            return;
        }

        const noCategoryText = this.i18n ? this.i18n.t('products.noCategory') : 'Без категории';
        const historyText = this.i18n ? this.i18n.t('dashboard.historyButton') : 'История';
        const adjustText = this.i18n ? this.i18n.t('dashboard.adjustButton') : 'Корректировка';

        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.sku}</td>
                <td>${product.category_name || noCategoryText}</td>
                <td>${product.quantity} / ${product.min_quantity}</td>
                <td>${product.max_quantity}</td>
                <td>${this.utils.formatCurrency(product.cost)}</td>
                <td>${product.supplier || '-'}</td>
                <td class="actions-cell">
                    <div class="action-buttons-horizontal">
                        <button onclick="warehouseApp.showProductHistory(${product.id})" class="btn btn-primary btn-sm">${historyText}</button>
                        ${this.auth.isManager() ? `
                            <button onclick="warehouseApp.adjustStock(${product.id})" class="btn btn-warning btn-sm">${adjustText}</button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    }
}

