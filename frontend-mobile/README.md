# TradeConnect Mobile

Application mobile officielle de **TradeConnect**, construite avec **Expo SDK 58**, **Expo Router** et **NativeTabs** (`expo-router/native-tabs`).

## Fonctionnalités

- **NativeTabs** (barre d'onglets native iOS/Android) : Dashboard, Analysis, Journal, Markets & Backtest, More
- **Dashboard** : KPIs en temps réel, courbe de croissance du capital, distribution Win/Loss, performance par session, métriques comportementales et trades récents
- **Analyse Technique & Psychologique** : Graphiques SVG interactifs (AreaLineChart, BarChart, DonutChart, RadarChart)
- **Journal de Trading** : CRUD complet, filtres par émotion et symbole, détail de trade + analyse IA Gemini
- **Markets & Backtest** : Graphique en chandeliers (`CandlestickChartSvg`), flux live Binance WebSocket (`BTCUSDT`), simulateur d'ordres
- **Coach IA (Gemini)** : Streaming SSE en temps réel (`/api/assistant/stream`)
- **Outils & Workspace** : Communautés, Macro Hub (taux + calendrier économique), Calculateur de lots & risque, Rapports de performance, Webhook MT4/MT5, Préférences de trading
- **Authentification Clerk** (`@clerk/expo`) + Mode Démo sans connexion
- **Thème Dark/Light** et **i18n** (fr, en, sw, ln, ar, zh-CN)

## Configuration

1. Copier `.env.example` vers `.env` et renseigner les variables :
   ```bash
   cp .env.example .env
   ```
   - `EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY` : clé publique Clerk
   - `EXPO_PUBLIC_API_URL` : URL du backend TradeConnect (ex. `http://localhost:5000/api`)

2. Installer les dépendances :
   ```bash
   npm install
   ```

3. Lancer l'application :
   ```bash
   npx expo start
   ```
   Scannez le QR code avec Expo Go (ou lancez sur émulateur Android / simulateur iOS).
