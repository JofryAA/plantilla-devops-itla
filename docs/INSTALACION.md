# Guía de Instalación

## 1. Requisitos previos
- **Node.js 22+** y **npm**
- **Git**
- **Docker** y **Docker Compose** (opcional para ejecución en contenedores)
- Cuenta de **GitHub** con repositorio público (para GitHub Actions, GHCR y GitHub Pages gratuitos)

## 2. Instalación local (sin Docker)

1. Clonar el repositorio:
   ```bash
   git clone https://github.com/JofryAA/plantilla-devops-itla.git
   cd plantilla-devops-itla
   ```
2. Instalar dependencias:
   ```bash
   npm install
   ```
3. Verificar calidad de código y pruebas:
   ```bash
   npm run lint
   npm test
   ```
4. Iniciar el servidor:
   ```bash
   npm start
   ```
   La aplicación quedará disponible en `http://localhost:3000` y creará automáticamente la base de datos en `data/tareas.db` (configurable mediante la variable de entorno `DB_PATH`).

## 3. Instalación con Docker / Docker Compose

### Con Docker Compose (recomendado)
```bash
docker compose up --build -d
```
Esto levanta el contenedor en el puerto `3000` con un volumen persistente (`tareas_data`) montado en `/app/data`.

### Con Docker directamente
```bash
docker build -t plantilla-devops-itla .
docker run -d --name tareas-app -p 3000:3000 -v tareas_data:/app/data plantilla-devops-itla
```

### Usando la imagen publicada en GHCR
```bash
docker pull ghcr.io/jofryaa/plantilla-devops-itla:latest
docker run -d -p 3000:3000 -v tareas_data:/app/data ghcr.io/jofryaa/plantilla-devops-itla:latest
```

## 4. Configuración en GitHub (CI/CD, GHCR y Pages)

1. Subir el código a la rama `main` de GitHub.
2. En **Settings → Pages → Build and deployment**, seleccionar **Source: GitHub Actions**.
3. En **Settings → Actions → General → Workflow permissions**, verificar que esté habilitado **Read and write permissions** (necesario para publicar en `ghcr.io` con `GITHUB_TOKEN`).
