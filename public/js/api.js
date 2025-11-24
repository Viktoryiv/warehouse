/**
 * API Client - модуль для работы с API
 */
class APIClient {
    constructor(auth) {
        this.auth = auth;
    }

    async fetchAPI(endpoint, options = {}) {
        try {
            const defaultHeaders = {
                'Authorization': `Bearer ${this.auth.getToken()}`,
                ...options.headers
            };
    
            // Если передаем body и это объект, преобразуем в JSON
            if (options.body && typeof options.body === 'object') {
                defaultHeaders['Content-Type'] = 'application/json';
                options.body = JSON.stringify(options.body);
            }
    
            const response = await fetch(`/api${endpoint}`, {
                headers: defaultHeaders,
                ...options
            });
    
            console.log(`API ${options.method || 'GET'} ${endpoint}:`, response.status);
    
            if (response.status === 401) {
                this.auth.logout();
                throw new Error('Требуется авторизация');
            }
    
            if (!response.ok) {
                let errorMessage = `HTTP error ${response.status}`;
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.error || errorMessage;
                } catch (e) {
                    // Не удалось распарсить JSON ошибку
                }
                throw new Error(errorMessage);
            }
    
            // Для ответов без тела (например, DELETE)
            if (response.status === 204 || response.headers.get('content-length') === '0') {
                return { success: true };
            }
    
            return await response.json();
        } catch (error) {
            console.error('API Fetch Error:', error);
            
            // Обрабатываем сетевые ошибки
            if (error instanceof TypeError && error.message.includes('fetch')) {
                if (window.warehouseApp && window.warehouseApp.errorHandler) {
                    window.warehouseApp.errorHandler.handleNetworkError();
                }
            }
            
            throw error;
        }
    }
}

