# BigQuery Release Pulse 📊✨

A premium web application built with Python Flask and vanilla HTML, JavaScript, and CSS. It fetches Google Cloud's BigQuery release notes from the official Atom feed and presents them in a beautiful, interactive dashboard. It also features a custom Twitter/X Composer modal to quickly share updates with your network.

---

## 🚀 Features

*   **Smart RSS Feed Parsing**: Fetches the official Google Cloud BigQuery Release XML feed and intelligently splits daily releases into individual card items based on type tags.
*   **Premium Developer Theme**: Clean dark-mode dashboard inspired by Google Cloud aesthetics, built with glassmorphism panels, pulsing status indicators, and sleek custom hover animations.
*   **Dynamic Filtering**: Instantly filter notes by release category (Features, Announcements, Changes, Issues, Breaking Changes, and All Updates).
*   **Real-time Search**: Search keyword search completely client-side.
*   **Custom Twitter/X Composer**: Click any card to open a custom-designed composer modal with a character counter (enforcing the 280-character limit) and one-click posting using Twitter Web Intent.
*   **One-Click Copy Feedback**: Copy formatted notes directly to your clipboard with animated checkmark micro-feedback.
*   **Short-term Server-side Caching**: Employs an in-memory server cache (expires after 10 minutes) to keep feed requests fast and avoid spamming Google's documentation servers.

---

## 🛠️ Technology Stack

*   **Backend**: Python 3.12, Flask (Web framework), Requests (API fetching), BeautifulSoup4 (HTML parser)
*   **Frontend**: Plain HTML5, Vanilla CSS3 (Custom responsive layout & grids), Vanilla JavaScript (ES6+, asynchronous API fetch and DOM manipulation)
*   **Design & Typography**: FontAwesome 6 (Vector icons), Google Fonts (Inter, Outfit, JetBrains Mono)

---

## 💻 Installation & Getting Started

### Prerequisites
Make sure you have **Python 3.12+** installed on your system.

### Steps

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/vamshi77601/BigQuery-event-talks-app.git
    cd BigQuery-event-talks-app
    ```

2.  **Set up a Virtual Environment**:
    Create a local `.venv` folder to keep your Python packages isolated.
    ```bash
    python -m venv .venv
    ```

3.  **Activate the Virtual Environment**:
    *   **Windows (PowerShell)**:
        ```powershell
        .venv\Scripts\Activate.ps1
        ```
    *   **Windows (CMD)**:
        ```cmd
        .venv\Scripts\activate.bat
        ```
    *   **macOS / Linux**:
        ```bash
        source .venv/bin/activate
        ```

4.  **Install dependencies**:
    ```bash
    pip install -r requirements.txt
    ```

5.  **Run the Flask application**:
    ```bash
    python app.py
    ```

6.  **Open the dashboard**:
    Navigate to **[http://127.0.0.1:8000](http://127.0.0.1:8000)** in your web browser.

---

## 📁 Project Structure

```
BigQuery-event-talks-app/
├── app.py                  # Flask web server and feed parser logic
├── requirements.txt        # Backend dependencies
├── .gitignore              # Configured Git tracking exclusion rules
├── templates/
│   └── index.html          # Main HTML structure & modals
└── static/
    ├── css/
    │   └── style.css       # Visual stylesheets and responsive grids
    └── js/
        └── main.js         # Fetching, filtering, searching, and Twitter sharing handlers
```
