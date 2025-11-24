/**
 * Operations Module - складские операции
 */
class OperationsManager {
    constructor(api, auth, utils, productsManager, i18n) {
        this.api = api;
        this.auth = auth;
        this.utils = utils;
        this.productsManager = productsManager;
        this.i18n = i18n;
    }

    renderOperationForms() {
        this.productsManager.renderProductSelects();
        this.setupAdjustForm();
        // Небольшая задержка, чтобы убедиться, что формы отрендерены и видны
        setTimeout(() => {
            this.setupIncomingForm();
            this.setupOutgoingForm();
        }, 200);
    }

    setupIncomingForm() {
        const incomingForm = document.getElementById('incomingForm');
        if (!incomingForm) {
            console.warn('incomingForm not found');
            return;
        }

        // Удаляем все старые обработчики через клонирование
        const newForm = incomingForm.cloneNode(true);
        incomingForm.parentNode.replaceChild(newForm, incomingForm);

        // Теперь newForm в DOM с тем же ID
        const form = document.getElementById('incomingForm');
        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Incoming form submitted');
                const result = await this.addIncomingOperation();
                if (result && window.warehouseApp) {
                    await window.warehouseApp.loadProducts();
                    await window.warehouseApp.loadStats();
                }
            });
        }
    }

    setupOutgoingForm() {
        const outgoingForm = document.getElementById('outgoingForm');
        if (!outgoingForm) {
            console.warn('outgoingForm not found in DOM');
            return;
        }

        console.log('Setting up outgoing form');

        // Удаляем все старые обработчики через клонирование
        const newForm = outgoingForm.cloneNode(true);
        outgoingForm.parentNode.replaceChild(newForm, outgoingForm);

        // Теперь newForm в DOM с тем же ID
        const form = document.getElementById('outgoingForm');
        if (form) {
            console.log('Outgoing form found, adding event listener');
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                e.stopPropagation();
                console.log('Outgoing form submitted');
                const result = await this.addOutgoingOperation();
                if (result && window.warehouseApp) {
                    await window.warehouseApp.loadProducts();
                    await window.warehouseApp.loadStats();
                }
            });
        } else {
            console.error('Failed to find outgoingForm after replacement');
        }
    }

    setupAdjustForm() {
        const adjustForm = document.getElementById('adjustForm');
        if (adjustForm) {
            adjustForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.adjustQuantity();
            });
        }
    }

    async addIncomingOperation() {
        if (!this.auth.canPerformOperations()) {
            const errorMsg = this.i18n ? this.i18n.t('operations.noRights') : 'У вас нет прав для выполнения операций';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        const form = document.getElementById('incomingForm');
        if (!form) {
            console.error('incomingForm not found in DOM');
            const errorMsg = this.i18n ? this.i18n.t('operations.formNotFound') : 'Форма не найдена';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        const formData = new FormData(form);
        const productId = parseInt(formData.get('product_id'));
        const quantity = parseInt(formData.get('quantity'));

        console.log('Form data:', { productId, quantity, formData: Object.fromEntries(formData) });

        // Валидация
        if (!productId || isNaN(productId)) {
            const errorMsg = this.i18n ? this.i18n.t('operations.selectProduct') : 'Выберите товар';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        if (!quantity || isNaN(quantity) || quantity <= 0) {
            const errorMsg = this.i18n ? this.i18n.t('operations.invalidQuantity') : 'Введите корректное количество (больше 0)';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        const operation = {
            product_id: productId,
            quantity: quantity,
            reference: formData.get('reference') || null,
            notes: formData.get('notes') || null
        };

        try {
            console.log('Sending incoming operation:', operation);
            const response = await this.api.fetchAPI('/warehouse/incoming', {
                method: 'POST',
                body: operation
            });

            console.log('Incoming operation response:', response);
            const successMsg = this.i18n ? this.i18n.t('operations.incomingSuccess') : 'Приход успешно зарегистрирован';
            this.utils.showMessage(successMsg, 'success');
            form.reset();

            // Обновляем отчет, если он открыт
            if (window.warehouseApp && window.warehouseApp.reportsManager) {
                const currentSection = document.querySelector('.content-section.active');
                if (currentSection && currentSection.id === 'reports') {
                    await window.warehouseApp.reportsManager.loadMovementReport();
                }
            }

            return true;
        } catch (error) {
            console.error('Incoming operation error:', error);
            const errorMessage = error.message || (this.i18n ? this.i18n.t('operations.incomingError') : 'Ошибка при регистрации прихода');
            this.utils.showMessage(errorMessage, 'error');
            return false;
        }
    }

    async addOutgoingOperation() {
        if (!this.auth.canPerformOperations()) {
            const errorMsg = this.i18n ? this.i18n.t('operations.noRights') : 'У вас нет прав для выполнения операций';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        const form = document.getElementById('outgoingForm');
        if (!form) {
            const errorMsg = this.i18n ? this.i18n.t('operations.formNotFound') : 'Форма не найдена';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        const formData = new FormData(form);
        const productId = parseInt(formData.get('product_id'));
        const quantity = parseInt(formData.get('quantity'));

        // Валидация
        if (!productId || isNaN(productId)) {
            const errorMsg = this.i18n ? this.i18n.t('operations.selectProduct') : 'Выберите товар';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        if (!quantity || isNaN(quantity) || quantity <= 0) {
            const errorMsg = this.i18n ? this.i18n.t('operations.invalidQuantity') : 'Введите корректное количество (больше 0)';
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        // Проверяем наличие товара на складе
        const product = this.productsManager.products.find(p => p.id === productId);
        if (product && product.quantity < quantity) {
            const errorMsg = this.i18n ?
                `${this.i18n.t('operations.insufficientStock')}: ${product.quantity}` :
                `Недостаточно товара на складе. Доступно: ${product.quantity}`;
            this.utils.showMessage(errorMsg, 'error');
            return false;
        }

        const operation = {
            product_id: productId,
            quantity: quantity,
            reference: formData.get('reference') || null,
            notes: formData.get('notes') || null
        };

        try {
            console.log('Sending outgoing operation:', operation);
            const response = await this.api.fetchAPI('/warehouse/outgoing', {
                method: 'POST',
                body: operation
            });

            console.log('Outgoing operation response:', response);
            const successMsg = this.i18n ? this.i18n.t('operations.outgoingSuccess') : 'Расход успешно зарегистрирован';
            this.utils.showMessage(successMsg, 'success');
            form.reset();

            // Обновляем отчет, если он открыт
            if (window.warehouseApp && window.warehouseApp.reportsManager) {
                const currentSection = document.querySelector('.content-section.active');
                if (currentSection && currentSection.id === 'reports') {
                    await window.warehouseApp.reportsManager.loadMovementReport();
                }
            }

            return true;
        } catch (error) {
            console.error('Outgoing operation error:', error);
            const errorMessage = error.message || (this.i18n ? this.i18n.t('operations.outgoingError') : 'Ошибка при регистрации расхода');
            this.utils.showMessage(errorMessage, 'error');
            return false;
        }
    }

    async adjustQuantity() {
        if (!this.auth.isManager()) {
            const errorMsg = this.i18n ? this.i18n.t('operations.noRightsAdjust') : 'У вас нет прав для корректировки количества';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        const form = document.getElementById('adjustForm');
        const formData = new FormData(form);

        const productId = parseInt(formData.get('product_id'));
        const newQuantity = parseInt(formData.get('new_quantity'));
        const reason = formData.get('reason');

        // Валидация
        if (!productId || isNaN(newQuantity) || newQuantity < 0 || !reason?.trim()) {
            const errorMsg = this.i18n ? this.i18n.t('operations.fillFields') : 'Заполните все поля корректно';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        // Находим товар для проверки текущего количества
        const product = this.productsManager.products.find(p => p.id === productId);
        if (!product) {
            const errorMsg = this.i18n ? this.i18n.t('operations.productNotFound') : 'Товар не найден';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        if (newQuantity === product.quantity) {
            const infoMsg = this.i18n ? this.i18n.t('operations.quantityNotChanged') : 'Количество не изменилось';
            this.utils.showMessage(infoMsg, 'info');
            return;
        }

        try {
            const infoMsg = this.i18n ? this.i18n.t('operations.adjusting') : 'Выполняется корректировка...';
            this.utils.showMessage(infoMsg, 'info');

            const result = await this.api.fetchAPI('/warehouse/adjust', {
                method: 'POST',
                body: {
                    product_id: productId,
                    new_quantity: newQuantity,
                    reason: reason.trim()
                }
            });

            if (result && result.success) {
                this.utils.showMessage(
                    `${result.message || 'Количество успешно изменено!'}\n` +
                    `Разница: ${result.difference > 0 ? '+' : ''}${result.difference}`,
                    'success'
                );

                form.reset();
                return true;
            } else {
                const errorMsg = this.i18n ? this.i18n.t('operations.adjustError') : '❌ Не удалось изменить количество';
                this.utils.showMessage(errorMsg, 'error');
                return false;
            }

        } catch (error) {
            console.error('Adjust quantity error:', error);
            this.utils.showMessage(`❌ Ошибка: ${error.message}`, 'error');
            return false;
        }
    }

    async adjustStock(productId) {
        if (!this.auth.isManager()) {
            const errorMsg = this.i18n ? this.i18n.t('operations.noRightsAdjust') : 'У вас нет прав для корректировки количества';
            this.utils.showMessage(errorMsg, 'error');
            return;
        }

        const product = this.productsManager.products.find(p => p.id === productId);
        if (!product) {
            this.utils.showMessage('❌ Товар не найден', 'error');
            return;
        }

        // Показываем секцию операций и заполняем форму
        if (window.warehouseApp) {
            window.warehouseApp.showSection('operations');
        }

        // Ждем немного чтобы DOM обновился
        setTimeout(() => {
            const productSelect = document.getElementById('adjust_product');
            const quantityInput = document.getElementById('adjust_quantity');
            const reasonInput = document.getElementById('adjust_reason');

            if (productSelect && quantityInput && reasonInput) {
                productSelect.value = productId;
                quantityInput.value = product.quantity;
                reasonInput.value = 'Корректировка по инвентаризации';

                // Прокручиваем к форме корректировки
                document.getElementById('adjustOperations').scrollIntoView({ behavior: 'smooth' });
            }
        }, 100);
    }
}

