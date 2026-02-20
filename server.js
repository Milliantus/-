const express = require('express');
const app = express();
app.use(express.json());

app.post('/send-phone-request', async (req, res) => {
    const { botToken, chatId, leadId, subdomain, accessToken } = req.body;
    if (!botToken || !chatId) {
        return res.status(400).json({ error: 'Missing botToken or chatId' });
    }

    try {
        const telegramRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: '📱 Для продолжения поделитесь номером телефона',
                reply_markup: {
                    keyboard: [[{ text: '📱 Поделиться номером', request_contact: true }]],
                    resize_keyboard: true,
                    one_time_keyboard: true
                }
            })
        });

        if (!telegramRes.ok) {
            const errText = await telegramRes.text();
            throw new Error(`Telegram error: ${telegramRes.status} ${errText}`);
        }

        if (leadId && subdomain && accessToken) {
            await fetch(`https://${subdomain}.amocrm.ru/api/v4/notes`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify([{
                    entity_id: leadId,
                    note_type: 'common',
                    text: '📱 Запрос телефона отправлен (через локальный сервер)'
                }])
            });
        }

        res.json({ success: true });
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/send-message', async (req, res) => {
    const { botToken, chatId, text } = req.body;
    if (!botToken || !chatId || !text) {
        return res.status(400).json({ error: 'Missing data' });
    }
    try {
        const telegramRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text })
        });
        if (!telegramRes.ok) {
            const errText = await telegramRes.text();
            throw new Error(`Telegram error: ${telegramRes.status} ${errText}`);
        }
        res.json({ success: true });
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: error.message });
    }
});

app.post('/process-phone', async (req, res) => {
    const { botToken, chatId, leadId, contactId, contact, subdomain, accessToken } = req.body;
    if (!botToken || !chatId || !contact) {
        return res.status(400).json({ error: 'Missing data' });
    }

    try {
        const phone = contact.phone_number;
        const name = contact.first_name + (contact.last_name ? ' ' + contact.last_name : '');

        if (leadId && contactId && subdomain && accessToken) {
            await fetch(`https://${subdomain}.amocrm.ru/api/v4/contacts/${contactId}`, {
                method: 'PATCH',
                headers: {
                    'Authorization': `Bearer ${accessToken}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    name: name,
                    custom_fields_values: [{
                        field_code: 'PHONE',
                        values: [{ value: phone }]
                    }]
                })
            });
        }

        await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                chat_id: chatId,
                text: `✅ Спасибо! Номер ${phone} сохранён.`
            })
        });

        res.json({ success: true });
    } catch (error) {
        console.error('Server error:', error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Сервер запущен на http://localhost:${PORT}`);
});