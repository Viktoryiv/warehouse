const express = require('express');
const mysql = require('mysql2/promise');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key-here';

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100
});
app.use(limiter);

const dbConfig = {
    host: 'localhost',
    user: 'root',
    password: 'root',
    database: 'warehouse_manager'
};

let db;

async function initDatabase() {
    try {
        db = await mysql.createConnection(dbConfig);
        console.log('Connected to MySQL database');
    } catch (error) {
        console.error('Database connection failed:', error);
        process.exit(1);
    }
}

const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
        return res.status(401).json({ error: 'Требуется авторизация' });
    }

    jwt.verify(token, JWT_SECRET, (err, user) => {
        if (err) {
            return res.status(403).json({ error: 'Неверный токен' });
        }
        req.user = user;
        next();
    });
};

const requireRole = (roles) => {
    return (req, res, next) => {
        if (!roles.includes(req.user.role)) {
            return res.status(403).json({ error: 'Недостаточно прав' });
        }
        next();
    };
};

class WarehouseManager {
    static async getWarehouseStats() {
        const [products] = await db.execute('SELECT COUNT(*) as total_products, SUM(quantity) as total_items FROM products');
        const [lowStock] = await db.execute('SELECT COUNT(*) as low_stock_count FROM products WHERE quantity <= min_quantity');
        const [categories] = await db.execute('SELECT COUNT(*) as total_categories FROM categories');
        const [totalValue] = await db.execute('SELECT SUM(quantity * cost) as total_value FROM products');

        return {
            totalProducts: products[0].total_products,
            totalItems: products[0].total_items || 0,
            lowStockCount: lowStock[0].low_stock_count,
            totalCategories: categories[0].total_categories,
            totalValue: totalValue[0].total_value || 0
        };
    }

    static async searchProducts(query, categoryId = null) {
        let sql = `
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      WHERE p.name LIKE ? OR p.sku LIKE ? OR p.description LIKE ?
    `;
        let params = [`%${query}%`, `%${query}%`, `%${query}%`];

        if (categoryId) {
            sql += ' AND p.category_id = ?';
            params.push(categoryId);
        }

        const [products] = await db.execute(sql, params);
        return products;
    }

    static async getLowStockProducts() {
        const [products] = await db.execute(`
          SELECT p.*, c.name as category_name 
          FROM products p 
          LEFT JOIN categories c ON p.category_id = c.id 
          WHERE p.quantity <= p.min_quantity 
          ORDER BY p.quantity ASC
        `);
        return products;
    }

    static async createIncomingOperation(productId, quantity, reference, notes, userId) {
        await db.beginTransaction();

        try {
            const [product] = await db.execute('SELECT quantity FROM products WHERE id = ?', [productId]);
            if (!product || product.length === 0) {
                throw new Error('Товар не найден');
            }
            const previousQuantity = product[0].quantity;
            const newQuantity = previousQuantity + quantity;

            await db.execute('UPDATE products SET quantity = ? WHERE id = ?', [newQuantity, productId]);

            await db.execute(
                'INSERT INTO operations (product_id, type, quantity, previous_quantity, new_quantity, reference, notes, performed_by, performed_at) VALUES (?, "incoming", ?, ?, ?, ?, ?, ?, NOW())',
                [productId, quantity, previousQuantity, newQuantity, reference, notes, userId]
            );

            await db.commit();
            return { success: true, newQuantity };
        } catch (error) {
            await db.rollback();
            throw error;
        }
    }

    static async createOutgoingOperation(productId, quantity, reference, notes, userId) {
        await db.beginTransaction();

        try {
            const [product] = await db.execute('SELECT quantity FROM products WHERE id = ?', [productId]);
            if (!product || product.length === 0) {
                throw new Error('Товар не найден');
            }
            const previousQuantity = product[0].quantity;

            if (previousQuantity < quantity) {
                throw new Error('Недостаточно товара на складе');
            }

            const newQuantity = previousQuantity - quantity;

            await db.execute('UPDATE products SET quantity = ? WHERE id = ?', [newQuantity, productId]);

            await db.execute(
                'INSERT INTO operations (product_id, type, quantity, previous_quantity, new_quantity, reference, notes, performed_by, performed_at) VALUES (?, "outgoing", ?, ?, ?, ?, ?, ?, NOW())',
                [productId, quantity, previousQuantity, newQuantity, reference, notes, userId]
            );

            await db.commit();
            return { success: true, newQuantity };
        } catch (error) {
            await db.rollback();
            throw error;
        }
    }

    static async adjustQuantity(productId, newQuantity, reason, userId) {
        try {
            console.log('Starting quantity adjustment:', {
                productId,
                newQuantity,
                reason,
                userId
            });

            // Получаем текущие данные товара
            const [productRows] = await db.execute(
                'SELECT id, name, quantity FROM products WHERE id = ?',
                [productId]
            );

            if (productRows.length === 0) {
                throw new Error('Товар не найден');
            }

            const product = productRows[0];
            const previousQuantity = parseInt(product.quantity);
            const adjustedQuantity = parseInt(newQuantity);

            console.log('Product found:', {
                name: product.name,
                previousQuantity,
                adjustedQuantity
            });

            if (previousQuantity === adjustedQuantity) {
                throw new Error('Новое количество совпадает с текущим');
            }

            // Обновляем количество товара
            const [updateResult] = await db.execute(
                'UPDATE products SET quantity = ? WHERE id = ?',
                [adjustedQuantity, productId]
            );

            if (updateResult.affectedRows === 0) {
                throw new Error('Не удалось обновить количество товара');
            }

            // Рассчитываем разницу для записи в операции
            const quantityDifference = adjustedQuantity - previousQuantity;

            // Создаем запись об операции
            const [operationResult] = await db.execute(
                `INSERT INTO operations 
                 (product_id, type, quantity, previous_quantity, new_quantity, reference, notes, performed_by, performed_at) 
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
                [
                    productId,
                    'adjustment',
                    Math.abs(quantityDifference),
                    previousQuantity,
                    adjustedQuantity,
                    'КОРРЕКТИРОВКА',
                    reason || 'Корректировка количества',
                    userId
                ]
            );

            console.log('Quantity adjustment successful:', {
                productId,
                previousQuantity,
                newQuantity: adjustedQuantity,
                difference: quantityDifference,
                operationId: operationResult.insertId
            });

            return {
                success: true,
                previousQuantity,
                newQuantity: adjustedQuantity,
                difference: quantityDifference,
                operationId: operationResult.insertId,
                message: `Количество успешно изменено: ${previousQuantity} → ${adjustedQuantity}`
            };

        } catch (error) {
            console.error('Quantity adjustment failed:', error);
            throw error;
        }
    }


    static async getMovementReport(startDate, endDate) {
        // Убеждаемся, что endDate включает весь день (до 23:59:59)
        const endDateWithTime = endDate.includes(' ') ? endDate : `${endDate} 23:59:59`;
        const startDateWithTime = startDate.includes(' ') ? startDate : `${startDate} 00:00:00`;
        
        console.log('Movement report query:', { startDate: startDateWithTime, endDate: endDateWithTime });
        
        const [report] = await db.execute(`
      SELECT 
        p.name as product_name,
        p.sku,
        c.name as category_name,
        COALESCE(SUM(CASE WHEN o.type = 'incoming' THEN o.quantity ELSE 0 END), 0) as total_incoming,
        COALESCE(SUM(CASE WHEN o.type = 'outgoing' THEN o.quantity ELSE 0 END), 0) as total_outgoing,
        COUNT(o.id) as total_operations
      FROM operations o
      LEFT JOIN products p ON o.product_id = p.id
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE o.performed_at >= ? AND o.performed_at <= ?
      GROUP BY p.id, p.name, p.sku, c.name
      ORDER BY total_operations DESC
    `, [startDateWithTime, endDateWithTime]);

        console.log('Movement report result:', report);
        return report;
    }

    static async getTurnoverAnalysis() {
        const [analysis] = await db.execute(`
      SELECT 
        p.id,
        p.name,
        p.sku,
        c.name as category_name,
        p.quantity,
        p.cost,
        p.price,
        COUNT(o.id) as operation_count,
        SUM(CASE WHEN o.type = 'outgoing' THEN o.quantity ELSE 0 END) as total_sold,
        (SUM(CASE WHEN o.type = 'outgoing' THEN o.quantity ELSE 0 END) * p.price) as turnover_value
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      LEFT JOIN operations o ON p.id = o.product_id AND o.performed_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
      GROUP BY p.id, p.name, p.sku, c.name, p.quantity, p.cost, p.price
      ORDER BY turnover_value DESC
    `);

        return analysis;
    }

    static async generateReplenishmentOrders() {
        const [products] = await db.execute(`
      SELECT 
        p.*,
        c.name as category_name,
        (p.max_quantity - p.quantity) as required_quantity
      FROM products p
      LEFT JOIN categories c ON p.category_id = c.id
      WHERE p.quantity <= p.min_quantity AND (p.max_quantity - p.quantity) > 0
    `);

        return products.map(product => ({
            product_id: product.id,
            product_name: product.name,
            sku: product.sku,
            current_quantity: product.quantity,
            min_quantity: product.min_quantity,
            max_quantity: product.max_quantity,
            required_quantity: product.required_quantity,
            supplier: product.supplier
        }));
    }

    static async getProductHistory(productId) {
        const [history] = await db.execute(`
            SELECT 
                o.id,
                o.type,
                o.quantity,
                o.previous_quantity,
                o.new_quantity,
                o.reference,
                o.notes,
                o.performed_at,
                u.full_name as performed_by_name,
                p.name as product_name,
                p.sku
            FROM operations o
            LEFT JOIN users u ON o.performed_by = u.id
            LEFT JOIN products p ON o.product_id = p.id
            WHERE o.product_id = ?
            ORDER BY o.performed_at DESC
            LIMIT 100
        `, [productId]);

        return history;
    }

    static async getUserStatsReport() {
        const [report] = await db.execute(`
            SELECT 
                role,
                COUNT(*) as total_users,
                SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END) as active_users,
                SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END) as inactive_users
            FROM users
            GROUP BY role
            ORDER BY 
                CASE role
                    WHEN 'admin' THEN 1
                    WHEN 'manager' THEN 2
                    WHEN 'worker' THEN 3
                    ELSE 4
                END
        `);

        return report;
    }
}

app.post('/api/auth/register', async (req, res) => {
    try {
        const { username, password, email, full_name, role = 'worker' } = req.body;

        if (!username || !password || !email || !full_name) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }

        if (password.length < 6) {
            return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            'INSERT INTO users (username, password, email, role, full_name) VALUES (?, ?, ?, ?, ?)',
            [username, hashedPassword, email, role, full_name]
        );

        const token = jwt.sign(
            {
                id: result.insertId,
                username: username,
                role: role
            },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        const user = {
            id: result.insertId,
            username: username,
            email: email,
            role: role,
            full_name: full_name
        };

        res.status(201).json({
            message: 'Пользователь успешно зарегистрирован',
            token: token,
            user: user
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
        } else {
            console.error('Registration error:', error);
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
});

app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        const [users] = await db.execute('SELECT * FROM users WHERE username = ? AND is_active = TRUE', [username]);
        if (users.length === 0) {
            return res.status(401).json({ error: 'Неверные учетные данные' });
        }

        const user = users[0];
        const validPassword = await bcrypt.compare(password, user.password);
        if (!validPassword) {
            return res.status(401).json({ error: 'Неверные учетные данные' });
        }

        const token = jwt.sign(
            { id: user.id, username: user.username, role: user.role },
            JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                full_name: user.full_name
            }
        });
    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/auth/me', authenticateToken, async (req, res) => {
    try {
        const [users] = await db.execute('SELECT id, username, email, role, full_name FROM users WHERE id = ?', [req.user.id]);
        if (users.length === 0) {
            return res.status(404).json({ error: 'Пользователь не найден' });
        }
        res.json(users[0]);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/users', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        const [users] = await db.execute(`
            SELECT id, username, email, role, full_name, is_active, created_at 
            FROM users 
            ORDER BY created_at DESC
        `);
        res.json(users);
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/users', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        const { username, password, email, full_name, role = 'worker' } = req.body;

        if (!username || !password || !email || !full_name || !role) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }

        // Проверяем длину пароля
        if (password.length < 6) {
            return res.status(400).json({ error: 'Пароль должен содержать минимум 6 символов' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const [result] = await db.execute(
            'INSERT INTO users (username, password, email, role, full_name) VALUES (?, ?, ?, ?, ?)',
            [username, hashedPassword, email, role, full_name]
        );

        res.status(201).json({
            message: 'Пользователь успешно создан',
            user: {
                id: result.insertId,
                username: username,
                email: email,
                role: role,
                full_name: full_name
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
        } else {
            console.error('User creation error:', error);
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
});

app.put('/api/users/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        const { username, email, role, full_name, is_active } = req.body;
        const userId = req.params.id;

        if (!username || !email || !role || !full_name) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }

        if (parseInt(userId) === req.user.id && role !== 'admin') {
            return res.status(400).json({ error: 'Нельзя изменить свою собственную роль' });
        }

        await db.execute(
            'UPDATE users SET username = ?, email = ?, role = ?, full_name = ?, is_active = ? WHERE id = ?',
            [username, email, role, full_name, is_active, userId]
        );

        res.json({
            message: 'Пользователь успешно обновлен',
            user: {
                id: userId,
                username,
                email,
                role,
                full_name,
                is_active
            }
        });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Пользователь с таким именем или email уже существует' });
        } else {
            console.error('Update user error:', error);
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
});

app.delete('/api/users/:id', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        if (parseInt(req.params.id) === req.user.id) {
            return res.status(400).json({ error: 'Нельзя удалить собственный аккаунт' });
        }

        await db.execute('DELETE FROM users WHERE id = ?', [req.params.id]);
        res.json({ message: 'Пользователь успешно удален' });
    } catch (error) {
        console.error('Delete user error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.put('/api/users/:id/block', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        if (userId === req.user.id) {
            return res.status(400).json({ error: 'Нельзя заблокировать собственный аккаунт' });
        }

        await db.execute('UPDATE users SET is_active = FALSE WHERE id = ?', [userId]);
        res.json({ message: 'Пользователь успешно заблокирован' });
    } catch (error) {
        console.error('Block user error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.put('/api/users/:id/unblock', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        const userId = parseInt(req.params.id);
        await db.execute('UPDATE users SET is_active = TRUE WHERE id = ?', [userId]);
        res.json({ message: 'Пользователь успешно разблокирован' });
    } catch (error) {
        console.error('Unblock user error:', error);
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/products', authenticateToken, async (req, res) => {
    try {
        const [products] = await db.execute(`
      SELECT p.*, c.name as category_name 
      FROM products p 
      LEFT JOIN categories c ON p.category_id = c.id 
      ORDER BY p.name
    `);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/products', authenticateToken, requireRole(['manager']), async (req, res) => {
    try {
        const { name, description, sku, category_id, price, cost, quantity, min_quantity, max_quantity, unit, location, supplier } = req.body;

        const [result] = await db.execute(
            `INSERT INTO products (name, description, sku, category_id, price, cost, quantity, min_quantity, max_quantity, unit, location, supplier, created_by) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, description, sku, category_id, price, cost, quantity, min_quantity, max_quantity, unit, location, supplier, req.user.id]
        );

        res.status(201).json({ id: result.insertId, message: 'Продукт успешно создан' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Товар с таким SKU уже существует' });
        } else {
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
});

app.put('/api/products/:id', authenticateToken, requireRole(['manager']), async (req, res) => {
    try {
        const { name, description, sku, category_id, price, cost, min_quantity, max_quantity, unit, location, supplier } = req.body;

        await db.execute(
            `UPDATE products SET name = ?, description = ?, sku = ?, category_id = ?, price = ?, cost = ?, 
             min_quantity = ?, max_quantity = ?, unit = ?, location = ?, supplier = ? WHERE id = ?`,
            [name, description, sku, category_id, price, cost, min_quantity, max_quantity, unit, location, supplier, req.params.id]
        );

        res.json({ message: 'Продукт успешно обновлен' });
    } catch (error) {
        if (error.code === 'ER_DUP_ENTRY') {
            res.status(400).json({ error: 'Товар с таким SKU уже существует' });
        } else {
            res.status(500).json({ error: 'Ошибка сервера' });
        }
    }
});

app.get('/api/warehouse/stats', authenticateToken, async (req, res) => {
    try {
        const stats = await WarehouseManager.getWarehouseStats();
        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/warehouse/low-stock', authenticateToken, async (req, res) => {
    try {
        const products = await WarehouseManager.getLowStockProducts();
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.post('/api/warehouse/incoming', authenticateToken, requireRole(['manager', 'worker']), async (req, res) => {
    try {
        const { product_id, quantity, reference, notes } = req.body;
        const result = await WarehouseManager.createIncomingOperation(product_id, quantity, reference, notes, req.user.id);
        res.json(result);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

app.post('/api/warehouse/outgoing', authenticateToken, requireRole(['manager', 'worker']), async (req, res) => {
    try {
        const { product_id, quantity, reference, notes } = req.body;
        console.log('Outgoing operation request:', { product_id, quantity, reference, notes, userId: req.user.id });
        
        if (!product_id || !quantity) {
            return res.status(400).json({ error: 'Не указаны обязательные поля: product_id, quantity' });
        }
        
        const result = await WarehouseManager.createOutgoingOperation(
            parseInt(product_id), 
            parseInt(quantity), 
            reference || null, 
            notes || null, 
            req.user.id
        );
        console.log('Outgoing operation result:', result);
        res.json(result);
    } catch (error) {
        console.error('Outgoing operation error:', error);
        res.status(400).json({ error: error.message });
    }
});

app.post('/api/warehouse/adjust', authenticateToken, requireRole(['admin', 'manager']), async (req, res) => {
    try {
        console.log('Adjust endpoint called by:', req.user);

        const { product_id, new_quantity, reason } = req.body;
        console.log('Adjust request:', { product_id, new_quantity, reason });

        // Валидация
        if (!product_id || new_quantity === undefined || !reason) {
            return res.status(400).json({ error: 'Все поля обязательны' });
        }

        const result = await WarehouseManager.adjustQuantity(
            parseInt(product_id),
            parseInt(new_quantity),
            reason,
            req.user.id
        );

        res.json(result);
    } catch (error) {
        console.error('Adjust endpoint error:', error);
        res.status(500).json({ error: error.message || 'Ошибка при корректировке' });
    }
});

app.get('/api/warehouse/search', authenticateToken, async (req, res) => {
    try {
        const { q, category_id } = req.query;
        const products = await WarehouseManager.searchProducts(q, category_id);
        res.json(products);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/warehouse/report/movements', authenticateToken, requireRole(['manager', 'admin']), async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        console.log('Movement report request:', { start_date, end_date });
        
        if (!start_date || !end_date) {
            return res.status(400).json({ error: 'Не указаны даты начала и окончания периода' });
        }
        
        const report = await WarehouseManager.getMovementReport(start_date, end_date);
        console.log('Movement report returned:', report.length, 'items');
        res.json(report);
    } catch (error) {
        console.error('Movement report error:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

app.get('/api/warehouse/report/turnover', authenticateToken, requireRole(['manager', 'admin']), async (req, res) => {
    try {
        const analysis = await WarehouseManager.getTurnoverAnalysis();
        res.json(analysis);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/warehouse/replenishment-orders', authenticateToken, requireRole(['manager', 'admin']), async (req, res) => {
    try {
        const orders = await WarehouseManager.generateReplenishmentOrders();
        res.json(orders);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/reports/users', authenticateToken, requireRole(['admin']), async (req, res) => {
    try {
        const report = await WarehouseManager.getUserStatsReport();
        res.json(report);
    } catch (error) {
        console.error('User stats report error:', error);
        res.status(500).json({ error: 'Ошибка сервера: ' + error.message });
    }
});

app.get('/api/categories', authenticateToken, async (req, res) => {
    try {
        const [categories] = await db.execute('SELECT * FROM categories ORDER BY name');
        res.json(categories);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/api/operations/product/:productId', authenticateToken, async (req, res) => {
    try {
        const history = await WarehouseManager.getProductHistory(req.params.productId);
        res.json(history);
    } catch (error) {
        res.status(500).json({ error: 'Ошибка сервера' });
    }
});

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

initDatabase().then(() => {
    app.listen(PORT, () => {
        console.log(`Сервер запущен на порту ${PORT}`);
        console.log(`Откройте http://localhost:${PORT} в браузере`);
    });
});