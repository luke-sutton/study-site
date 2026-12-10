# Docker & Containers

> **Remember:** A **container** packages an app with everything it needs (runtime, libraries, settings), so it runs the same on your laptop, in CI and in production. A **Dockerfile** is the recipe, `docker build` turns it into an **image**, and `docker run` starts a **container** from that image. **Docker Compose** runs several containers together.

## Why containers?

"It works on my machine" happens because machines differ: a different Node or Python version, a missing system library, a different operating system. A container brings its own environment with it, so:

- everyone (and every server) runs **exactly** the same thing
- a new developer can start the whole app with one command
- the same image moves from CI to staging to production unchanged

A container is lighter than a virtual machine: it shares the host's operating system kernel instead of running a whole operating system of its own, so it starts in seconds.

## Images and containers

| Term | Means | Like… |
|---|---|---|
| **Image** | a read-only package of the app and its environment, built from a Dockerfile | a class, or an installer |
| **Container** | a running instance of an image | an object, or the installed, running app |
| **Registry** | a place that stores images | GitHub for images: Docker Hub, GitHub Container Registry, AWS ECR |
| **Dockerfile** | the recipe for building an image | a build script |

## A Dockerfile for each stack

Each instruction adds a **layer** to the image. Docker caches layers, so copying the dependency list and installing **before** copying the rest of the code means dependencies are only reinstalled when they change.

A Node.js API:

```dockerfile
FROM node:22-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server.js"]
```

A Python (FastAPI) API:

```dockerfile
FROM python:3.13-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

A .NET API, using a **multi-stage build**: compile with the large SDK image, then copy only the output into the small runtime image:

```dockerfile
FROM mcr.microsoft.com/dotnet/sdk:9.0 AS build
WORKDIR /src
COPY . .
RUN dotnet publish -c Release -o /app

FROM mcr.microsoft.com/dotnet/aspnet:9.0
WORKDIR /app
COPY --from=build /app .
EXPOSE 8080
ENTRYPOINT ["dotnet", "Shop.Api.dll"]
```

| Instruction | Does |
|---|---|
| `FROM` | the base image to start from (pin a version, never just `latest`) |
| `WORKDIR` | the folder inside the image to work in |
| `COPY` | copy files from your project into the image |
| `RUN` | run a command **while building** (install packages, compile) |
| `ENV` | set an environment variable |
| `EXPOSE` | document which port the app listens on |
| `CMD` / `ENTRYPOINT` | the command to run when a **container starts** |

Add a `.dockerignore` file (like `.gitignore`) so `COPY . .` skips `node_modules`, `.venv`, `bin`, `obj`, `.git` and `.env`.

> **Gotcha:** Inside a container, a server must listen on `0.0.0.0`, not `localhost` (`127.0.0.1`). `localhost` inside the container means "only the container itself", so nothing outside can reach it.

## Building and running

```bash
docker build -t shop-api .                 # build an image called shop-api from ./Dockerfile
docker run -p 3000:3000 shop-api           # run it: host port 3000 → container port 3000
docker run -d -p 3000:3000 --env-file .env shop-api   # in the background, with settings from .env
docker ps                                   # list running containers
docker logs <container-id>                  # see its output
docker stop <container-id>                  # stop it
docker images                               # list images on this machine
```

`-p HOST:CONTAINER` maps a port on your machine to a port inside the container. Without it, you can't reach the app.

## Docker Compose: several containers together

Most apps need more than one service, such as an API and a database. `compose.yaml` describes them all:

```yaml
services:
  api:
    build: .
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgres://shop:secret@db:5432/shop
    depends_on:
      - db

  db:
    image: postgres:17
    environment:
      POSTGRES_USER: shop
      POSTGRES_PASSWORD: secret
      POSTGRES_DB: shop
    volumes:
      - db-data:/var/lib/postgresql/data

volumes:
  db-data:
```

```bash
docker compose up --build     # build and start everything (Ctrl + C to stop)
docker compose up -d          # start in the background
docker compose down           # stop and remove the containers (the volume's data is kept)
```

Inside Compose, services reach each other **by service name**: the API connects to the host `db`, not `localhost`. The **volume** keeps the database's files when the container is removed.

> **Note:** The password in this file is fine for local development only. In production, secrets come from the platform's secret store.

## Quick recap

- Image = the packaged app; container = a running image; registry = where images are stored.
- Dockerfile: `FROM`, `WORKDIR`, `COPY` dependencies, `RUN` install, `COPY` code, `CMD`.
- Copy dependency files first for faster rebuilds; use `.dockerignore`; listen on `0.0.0.0`.
- `docker build -t`, `docker run -p`, `docker compose up`.
