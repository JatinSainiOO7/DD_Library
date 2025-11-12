# Library Seat Reservation System

A client-only web application for managing library seat reservations. Built with vanilla HTML, SCSS, and JavaScript using IndexedDB for local data persistence.

## ⚠️ Demo Application Notice

This is a demonstration application that stores all data locally in your browser.

- Passwords are stored in plaintext (not encrypted)
- Data is not synchronized or backed up
- Do not use real passwords or sensitive information
- This application is for demonstration purposes only

For production use, implement proper authentication, encryption, and server-side storage.

## Features

- **Student Features**
  - Register and login
  - View seat map with real-time availability
  - Reserve seats with time range selection
  - Check-in and check-out
  - View reservation history

- **Admin Features**
  - User management
  - Seat management
  - Settings configuration
  - Data export/import
  - Database reset

## Technology Stack

- HTML5
- SCSS (compiled to CSS)
- Vanilla JavaScript (ES6+)
- IndexedDB for local storage

## Project Structure

```
library-seat-reservation/
├── index.html
├── assets/
│   ├── styles/
│   │   ├── main.scss (source)
│   │   ├── main.css (compiled)
│   │   ├── _variables.scss
│   │   ├── _mixins.scss
│   │   ├── _base.scss
│   │   ├── _layout.scss
│   │   ├── _components.scss
│   │   └── _utilities.scss
│   ├── scripts/
│   │   ├── main.js
│   │   ├── db-manager.js
│   │   ├── repositories/
│   │   ├── services/
│   │   ├── controllers/
│   │   ├── components/
│   │   └── utils/
│   └── data/
│       └── database.json
└── README.md
```

## Getting Started

1. Clone or download this repository
2. Open `index.html` in a modern web browser
3. The application will automatically load initial data on first run

## Browser Compatibility

- Chrome 24+
- Firefox 16+
- Safari 10+
- Edge 12+

## Development

### Compiling SCSS

If you make changes to SCSS files, compile them to CSS:

```bash
sass assets/styles/main.scss assets/styles/main.css
```

Or watch for changes:

```bash
sass --watch assets/styles/main.scss:assets/styles/main.css
```

## Default Credentials

### Admin Users
- Username: `admin` / Password: `admin123`
- Username: `owner` / Password: `owner123`

### Student Users
- Username: `student1` / Password: `pass123`
- Username: `student2` / Password: `pass123`
- Username: `student3` / Password: `pass123`
- Username: `student4` / Password: `pass123`

## License

This is a demonstration project for educational purposes.
