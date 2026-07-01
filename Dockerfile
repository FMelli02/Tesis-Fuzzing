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

# Instalar axios
RUN npm install -g axios

USER node

ENTRYPOINT ["tini", "--", "n8n"]
