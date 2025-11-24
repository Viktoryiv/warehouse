class Auth {
    constructor() {
        this.token = localStorage.getItem('warehouse_token');
        this.user = JSON.parse(localStorage.getItem('warehouse_user') || 'null');
        this.init();
    }

    init() {
        if (this.token && this.user) {
            this.validateToken();
        } else {
            this.redirectToLogin();
        }
    }

    async validateToken() {
        try {
            const response = await fetch('/api/auth/me', {
                headers: {
                    'Authorization': `Bearer ${this.token}`
                }
            });

            if (!response.ok) {
                throw new Error('Invalid token');
            }

            const data = await response.json();

            // Token is valid, user is authenticated
            if (window.location.pathname === '/login' || window.location.pathname === '/login.html') {
                window.location.href = '/';
            }
        } catch (error) {
            console.error('Token validation error:', error);
            this.logout();
        }
    }

    async login(username, password) {
        try {
            const response = await fetch('/api/auth/login', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ username, password })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Login failed');
            }

            this.token = data.token;
            this.user = data.user;

            localStorage.setItem('warehouse_token', this.token);
            localStorage.setItem('warehouse_user', JSON.stringify(this.user));

            window.location.href = '/';
        } catch (error) {
            console.error('Login error:', error);
            throw error;
        }
    }

    async register(username, email, full_name, password) {
        try {
            const response = await fetch('/api/auth/register', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    username,
                    email,
                    password,
                    full_name,
                    role: 'worker' // По умолчанию роль worker для новых пользователей
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.error || 'Registration failed');
            }

            // После успешной регистрации автоматически входим
            if (data.token && data.user) {
                this.token = data.token;
                this.user = data.user;
                localStorage.setItem('warehouse_token', this.token);
                localStorage.setItem('warehouse_user', JSON.stringify(this.user));
                window.location.href = '/';
            }

            return data;
        } catch (error) {
            console.error('Registration error:', error);
            throw error;
        }
    }

    logout() {
        this.token = null;
        this.user = null;
        localStorage.removeItem('warehouse_token');
        localStorage.removeItem('warehouse_user');
        this.redirectToLogin();
    }

    redirectToLogin() {
        if (window.location.pathname !== '/login' && window.location.pathname !== '/login.html') {
            window.location.href = '/login';
        }
    }

    getAuthHeaders() {
        return {
            'Authorization': `Bearer ${this.token}`,
            'Content-Type': 'application/json'
        };
    }

    isAuthenticated() {
        return !!(this.token && this.user);
    }

    getUser() {
        return this.user;
    }

    getToken() {
        return this.token;
    }

    hasRole(roles) {
        if (!this.user) return false;
        return Array.isArray(roles) ? roles.includes(this.user.role) : this.user.role === roles;
    }

    isAdmin() {
        return this.hasRole('admin');
    }

    isManager() {
        return this.hasRole(['admin', 'manager']);
    }

    isWorker() {
        return this.hasRole(['admin', 'manager', 'worker']);
    }

    canEditProducts() {
        return this.hasRole(['admin', 'manager']);
    }

    canViewReports() {
        return this.hasRole(['admin', 'manager']);
    }

    canManageUsers() {
        return this.hasRole('admin');
    }

    canPerformOperations() {
        return this.hasRole(['manager', 'worker']);
    }

    canAdjustQuantity() {
        return this.hasRole(['manager']); 
    }
}

const auth = new Auth();