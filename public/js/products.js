/**
 * Products Module - управление продуктами
 */
class ProductsManager {
    constructor(api, auth, utils, i18n) {
        this.api = api;
        this.auth = auth;
        this.utils = utils;
        this.i18n = i18n;
        this.products = [];
        this.categories = [];
    }

    async loadProducts() {
        this.products = await this.api.fetchAPI('/products') || [];
        this.renderProducts();
        return this.products;
    }

    async loadCategories() {
        this.categories = await this.api.fetchAPI('/categories') || [];
        this.renderCategories();
        return this.categories;
    }

    renderCategories() {
        const categorySelect = document.getElementById('category_id');
        if (categorySelect) {
            const selectText = this.i18n ? this.i18n.t('products.selectCategory') : 'Выберите категорию';
            categorySelect.innerHTML = `<option value="">${selectText}</option>` +
                this.categories.map(category =>
                    `<option value="${category.id}">${category.name}</option>`
                ).join('');
        }
    }

    renderProducts() {
        const tbody = document.getElementById('productsTable');
        if (!tbody) return;
    
        tbody.innerHTML = this.products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.sku}</td>
                <td>${product.category_name || (this.i18n ? this.i18n.t('products.noCategory') : 'Без категории')}</td>
                <td>${product.quantity} ${product.unit}</td>
                <td>${this.utils.formatCurrency(product.price)}</td>
                <td>
                    <span class="status-badge ${this.getStockStatus(product)}">
                        ${this.getStockStatusText(product)}
                    </span>
                </td>
                <td>${product.location || '-'}</td>
                <td class="actions-cell">
                    <div class="action-buttons-horizontal">
                        ${this.auth.isManager() ? `
                            <button onclick="warehouseApp.adjustStock(${product.id})" class="btn btn-warning btn-sm">
                                ${this.i18n ? this.i18n.t('products.adjustButton') : 'Корректировать'}
                            </button>
                        ` : ''}
                    </div>
                </td>
            </tr>
        `).join('');
    }

    getStockStatus(product) {
        if (product.quantity === 0) return 'status-out';
        if (product.quantity <= product.min_quantity) return 'status-low';
        return 'status-normal';
    }

    getStockStatusText(product) {
        if (!this.i18n) {
            if (product.quantity === 0) return 'Нет в наличии';
            if (product.quantity <= product.min_quantity) return 'Мало';
            return 'В наличии';
        }
        if (product.quantity === 0) return this.i18n.t('status.out');
        if (product.quantity <= product.min_quantity) return this.i18n.t('status.low');
        return this.i18n.t('status.inStock');
    }

    async addProduct() {
        if (!this.auth.isManager()) {
            const message = this.i18n ? this.i18n.t('products.noRights') : 'У вас нет прав для добавления товаров';
            this.utils.showMessage(message, 'error');
            return;
        }

        const formData = new FormData(document.getElementById('productForm'));
        const product = {
            name: formData.get('name'),
            description: formData.get('description'),
            sku: formData.get('sku'),
            category_id: formData.get('category_id') || null,
            price: parseFloat(formData.get('price')),
            cost: parseFloat(formData.get('cost')),
            quantity: parseInt(formData.get('quantity')),
            min_quantity: parseInt(formData.get('min_quantity')),
            max_quantity: parseInt(formData.get('max_quantity')),
            unit: formData.get('unit'),
            location: formData.get('location'),
            supplier: formData.get('supplier')
        };

        try {
            await this.api.fetchAPI('/products', {
                method: 'POST',
                body: JSON.stringify(product)
            });

            const successMsg = this.i18n ? this.i18n.t('products.productAdded') : 'Продукт успешно добавлен';
            this.utils.showMessage(successMsg, 'success');
            document.getElementById('productForm').reset();
            await this.loadProducts();
            return true;
        } catch (error) {
            const errorMsg = this.i18n ? this.i18n.t('products.productAddError') : 'Ошибка при добавлении продукта';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }
    }

    async searchProducts(query) {
        if (query.length < 2) {
            this.renderProducts();
            return;
        }

        const results = await this.api.fetchAPI(`/warehouse/search?q=${encodeURIComponent(query)}`);
        this.renderSearchResults(results);
    }

    renderSearchResults(products) {
        const tbody = document.getElementById('productsTable');
        if (!tbody) return;

        tbody.innerHTML = products.map(product => `
            <tr>
                <td>${product.name}</td>
                <td>${product.sku}</td>
                <td>${product.category_name}</td>
                <td>${product.quantity} ${product.unit}</td>
                <td>${this.utils.formatCurrency(product.price)}</td>
                <td>
                    <span class="status-badge ${this.getStockStatus(product)}">
                        ${this.getStockStatusText(product)}
                    </span>
                </td>
                <td>${product.location}</td>
                <td class="actions-cell">
                    <div class="action-buttons-horizontal">
                        <button onclick="warehouseApp.showProductHistory(${product.id})" class="btn btn-primary btn-sm">
                            ${this.i18n ? this.i18n.t('products.historyButton') : 'История'}
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    renderProductSelects() {
        const selects = [
            'incoming_product', 
            'outgoing_product', 
            'adjust_product'
        ];
        
        const selectText = this.i18n ? this.i18n.t('products.selectProduct') : 'Выберите продукт';
        
        selects.forEach(selectId => {
            const select = document.getElementById(selectId);
            if (select) {
                select.innerHTML = `<option value="">${selectText}</option>` +
                    this.products.map(product =>
                        `<option value="${product.id}">${product.name} (${product.sku}) - ${product.quantity} ${product.unit}</option>`
                    ).join('');
            }
        });
    }
}

