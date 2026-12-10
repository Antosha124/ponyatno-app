# Cloudflare Worker прокси для Gemini API

Прозрачный прокси на базе Cloudflare Workers для `https://generativelanguage.googleapis.com` с поддержкой streaming (SSE), всех заголовков и передачи API-ключа (`x-goog-api-key` или `?key=...`).

## Быстрый деплой (2 минуты)

### Вариант 1: Через браузер (без установки CLI)
1. Зайдите на [dash.cloudflare.com](https://dash.cloudflare.com/) → **Workers & Pages** → **Create** → **Create Worker**.
2. Задайте имя (например, `gemini-proxy`) и нажмите **Deploy**.
3. Нажмите **Edit code**, замените содержимое на код из файла `worker.js` и нажмите **Deploy**.
4. Скопируйте выданный адрес вида `https://gemini-proxy.<ваш-субдомен>.workers.dev`.

### Вариант 2: Через Wrangler CLI
```bash
npx wrangler login
npx wrangler deploy
```

## Подключение к проекту
Добавьте полученный URL в `.env.local`:
```env
GEMINI_BASE_URL=https://gemini-proxy.<ваш-субдомен>.workers.dev
```
Если `GEMINI_BASE_URL` не задана или пустая, SDK использует стандартный адрес Google.
