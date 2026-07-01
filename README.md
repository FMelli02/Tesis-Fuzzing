# Fuzzing Automatizado - Tesis

Workflow de fuzzing automatizado de aplicaciones web orquestado con n8n.  
Herramientas integradas: **OWASP ZAP + ffuf + SQLMap** sobre **DVWA** como target de pruebas.

---

## Requisitos previos

- Windows con WSL2 instalado (Ubuntu)
- Docker Desktop con integración WSL2 habilitada

### Verificar que Docker funciona en WSL

Abrís Ubuntu y ejecutás:

```bash
docker --version
docker compose version
```

Ambos comandos tienen que devolver una versión sin errores.

### Habilitar integración WSL2 en Docker Desktop

1. Abrís Docker Desktop en Windows
2. Vas a **Settings** → **Resources** → **WSL Integration**
3. Activás el toggle de **Ubuntu**
4. Click en **Apply & Restart**

---

## Instalación

### 1. Crear la carpeta del proyecto en WSL

Abrís Ubuntu y ejecutás:

```bash
mkdir -p ~/fuzzing-workflow
cd ~/fuzzing-workflow
```

### 2. Clonar wordlists necesarias

Las wordlists tienen que estar dentro de la carpeta del proyecto en WSL:

```bash
# Wordlists específicas para ffuf (repo liviano, clonar completo)
git clone https://github.com/OctaYus/Wordlists.git ~/fuzzing-workflow/wordlists
```

Para wordlists adicionales de SecLists (opcional, solo carpetas necesarias):

```bash
git clone --no-checkout --depth 1 https://github.com/danielmiessler/SecLists.git /tmp/seclists
cd /tmp/seclists
git sparse-checkout init --cone
git sparse-checkout set "Discovery/Web-Content" "Fuzzing/SQLi" "Fuzzing/XSS"
git checkout master
cp -r /tmp/seclists/Discovery ~/fuzzing-workflow/wordlists/
cp -r /tmp/seclists/Fuzzing ~/fuzzing-workflow/wordlists/
```

### 3. Crear el Dockerfile personalizado

n8n necesita un Dockerfile propio para incluir ffuf y sqlmap:

```bash
nano ~/fuzzing-workflow/Dockerfile
```

Pegás el siguiente contenido:

```dockerfile
FROM node:20-alpine

USER root

# Instalar dependencias base
RUN apk add --no-cache python3 py3-pip git curl bash tini

# Instalar sqlmap
RUN git clone --depth 1 https://github.com/sqlmapproject/sqlmap.git /opt/sqlmap && \
    ln -s /opt/sqlmap/sqlmap.py /usr/local/bin/sqlmap

# Instalar ffuf
RUN curl -L https://github.com/ffuf/ffuf/releases/download/v2.1.0/ffuf_2.1.0_linux_amd64.tar.gz \
    -o /tmp/ffuf.tar.gz && \
    tar -xzf /tmp/ffuf.tar.gz -C /usr/local/bin ffuf && \
    rm /tmp/ffuf.tar.gz

# Instalar n8n
RUN npm install -g n8n

USER node

ENTRYPOINT ["tini", "--", "n8n"]
```

Guardás con `Ctrl+O` → Enter → `Ctrl+X`.

### 4. Crear el docker-compose.yml

```bash
nano ~/fuzzing-workflow/docker-compose.yml
```

Pegás el siguiente contenido:

```yaml
services:

  n8n:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: n8n
    restart: unless-stopped
    ports:
      - "5678:5678"
    environment:
      - N8N_HOST=localhost
      - N8N_PORT=5678
      - N8N_PROTOCOL=http
      - WEBHOOK_URL=http://localhost:5678/
      - GENERIC_TIMEZONE=America/Argentina/Mendoza
      - TZ=America/Argentina/Mendoza
      - DB_TYPE=postgresdb
      - DB_POSTGRESDB_HOST=postgres
      - DB_POSTGRESDB_PORT=5432
      - DB_POSTGRESDB_DATABASE=n8n
      - DB_POSTGRESDB_USER=n8n
      - DB_POSTGRESDB_PASSWORD=n8npassword
      - NODE_FUNCTION_ALLOW_EXTERNAL=axios
      - NODE_FUNCTION_ALLOW_BUILTIN=*
      - N8N_RUNNERS_ENABLED=false
      - N8N_RUNNERS_TASK_TIMEOUT=1800
      - N8N_RUNNERS_HEARTBEAT_INTERVAL=30
    volumes:
      - n8n_data:/home/node/.n8n
      - ./wordlists:/wordlists:ro
    depends_on:
      - postgres
    networks:
      - fuzzing-net

  postgres:
    image: postgres:15
    container_name: postgres
    restart: unless-stopped
    environment:
      - POSTGRES_DB=n8n
      - POSTGRES_USER=n8n
      - POSTGRES_PASSWORD=n8npassword
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - fuzzing-net

  dvwa:
    image: vulnerables/web-dvwa
    container_name: dvwa
    restart: unless-stopped
    ports:
      - "8080:80"
    networks:
      - fuzzing-net

  zap:
    image: ghcr.io/zaproxy/zaproxy:stable
    container_name: zap
    restart: unless-stopped
    ports:
      - "8090:8090"
    command: zap.sh -daemon -host 0.0.0.0 -port 8090 -config api.key=zapkey123 -config api.addrs.addr.name=.* -config api.addrs.addr.regex=true
    networks:
      - fuzzing-net

volumes:
  n8n_data:
  postgres_data:

networks:
  fuzzing-net:
    driver: bridge
```

Guardás con `Ctrl+O` → Enter → `Ctrl+X`.

### 5. Levantar los contenedores

La primera vez tarda varios minutos porque construye la imagen de n8n:

```bash
docker compose up -d --build
```

Verificás que todos estén corriendo:

```bash
docker compose ps
```

Deberías ver 4 contenedores: `n8n`, `postgres`, `dvwa`, `zap`.

### 6. Crear las tablas en PostgreSQL

```bash
docker cp ~/fuzzing-workflow/init.sql postgres:/init.sql
docker exec -it postgres psql -U n8n -d n8n -f /init.sql
```

Deberías ver: `CREATE TABLE`, `CREATE TABLE`, `CREATE INDEX` x3.

---

## Configuración de n8n

### 1. Crear usuario

Abrís el navegador en **http://localhost:5678** y creás tu usuario la primera vez.

### 2. Configurar credencial de PostgreSQL

1. Menú izquierdo → **Credentials**
2. Click en **Add credential**
3. Buscás **Postgres** y lo seleccionás
4. Completás los datos:
   - **Host:** `postgres`
   - **Database:** `n8n`
   - **User:** `n8n`
   - **Password:** `n8npassword`
   - **Port:** `5432`
5. Nombre: **PostgreSQL Tesis**
6. Click en **Save**

### 3. Importar el workflow

1. Menú izquierdo → **Workflows**
2. Click en **Add workflow** → **Import from file**
3. Seleccionás el archivo `workflow.json` de este repositorio
4. En el nodo **Guardar en PostgreSQL** seleccionás la credencial **PostgreSQL Tesis**
5. Guardás con `Ctrl+S`

---

## Ejecutar el workflow

Click en **Execute workflow** en n8n. El flujo completo tarda entre 25 y 40 minutos dependiendo del equipo, principalmente por el ZAP Active Scan.

Podés monitorear el progreso del ZAP Active Scan desde Ubuntu:

```bash
curl "http://localhost:8090/JSON/ascan/view/status/?apikey=zapkey123"
```

---

## Estructura del workflow

```
[Trigger Manual]
      ↓
[Configuración]         ← Define TARGET_URL, ZAP_URL, API key, wordlist
      ↓
[Limpiar Sesión ZAP]    ← Resetea ZAP antes de cada escaneo
      ↓
[ZAP Spider]            ← Descubre URLs mediante crawling (polling automático)
      ↓
[FFUF Fuzzing]          ← Descubre rutas ocultas con wordlist (~349 rutas en DVWA)
      ↓
[Inyectar URLs en ZAP]  ← Agrega rutas de ffuf al contexto de ZAP
      ↓
[ZAP Active Scan]       ← Escaneo activo de vulnerabilidades (20-30 min)
      ↓
[SQLMap]                ← Testea SQL Injection en URLs con parámetros
      ↓
[Consolidar Resultados] ← Unifica y normaliza todos los hallazgos
      ↓
[Guardar en PostgreSQL] ← Persiste el escaneo en la base de datos
      ↓
[Generar Reporte]       ← Produce reporte en formato Markdown
```

---

## Servicios y puertos

| Servicio   | URL                   | Descripción                  |
|------------|-----------------------|------------------------------|
| n8n        | http://localhost:5678 | Orquestador del workflow     |
| DVWA       | http://localhost:8080 | Aplicación vulnerable target |
| ZAP API    | http://localhost:8090 | API de OWASP ZAP             |
| PostgreSQL | localhost:5432        | Base de datos de resultados  |

---

## Notas importantes

- **API key de ZAP:** `zapkey123` — definida en `docker-compose.yml` y en el nodo **Configuración**
- **Target por defecto:** `http://dvwa` — se cambia en el nodo **Configuración**
- **SQLMap** no detecta SQL Injection en DVWA sin autenticación previa — mejora pendiente
- Los nodos de ZAP usan el módulo `http` nativo de Node.js (no axios) para evitar conflictos internos de n8n
- El ZAP Active Scan puede tardar entre 20 y 40 minutos dependiendo del target
