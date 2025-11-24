/**
 * Error Handler - централизованная обработка ошибок
 */
class ErrorHandler {
    constructor(utils) {
        this.utils = utils;
        this.setupGlobalErrorHandling();
    }

    setupGlobalErrorHandling() {
        // Обработка необработанных ошибок
        window.addEventListener('error', (event) => {
            this.handleError(event.error || event.message, 'error');
        });

        // Обработка отклоненных промисов
        window.addEventListener('unhandledrejection', (event) => {
            this.handleError(event.reason, 'error');
        });
    }

    handleError(error, type = 'error') {
        console.error('Error:', error);

        let message = 'Произошла ошибка';

        if (typeof error === 'string') {
            message = error;
        } else if (error instanceof Error) {
            message = error.message || error.toString();
        } else if (error && error.message) {
            message = error.message;
        } else if (error && error.error) {
            message = error.error;
        }

        // Показываем сообщение пользователю
        this.utils.showMessage(message, type);

        // Можно добавить отправку ошибок на сервер для логирования
        // this.logErrorToServer(error);
    }

    handleAPIError(error, context = '') {
        let message = 'Ошибка при выполнении запроса';

        if (error.message) {
            message = error.message;
        } else if (typeof error === 'string') {
            message = error;
        }

        if (context) {
            message = `${context}: ${message}`;
        }

        this.handleError(message, 'error');
    }

    handleValidationError(errors) {
        const errorMessages = Array.isArray(errors) 
            ? errors.join(', ') 
            : Object.values(errors).join(', ');
        
        this.utils.showMessage(`Ошибка валидации: ${errorMessages}`, 'error');
    }

    handleNetworkError() {
        this.utils.showMessage('Ошибка сети. Проверьте подключение к интернету.', 'error');
    }

    handleAuthError() {
        this.utils.showMessage('Ошибка авторизации. Пожалуйста, войдите снова.', 'error');
    }

    handlePermissionError(action = '') {
        const message = action 
            ? `У вас нет прав для выполнения действия: ${action}`
            : 'У вас нет прав для выполнения этого действия';
        this.utils.showMessage(message, 'error');
    }

    // Метод для логирования ошибок на сервер (опционально)
    async logErrorToServer(error) {
        try {
            await fetch('/api/errors/log', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    message: error.message || error.toString(),
                    stack: error.stack,
                    timestamp: new Date().toISOString(),
                    userAgent: navigator.userAgent,
                    url: window.location.href
                })
            });
        } catch (e) {
            console.error('Failed to log error to server:', e);
        }
    }
}

