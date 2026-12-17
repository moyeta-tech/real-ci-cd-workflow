# real-ci-cd-workflow · API "pacientes"

Pipeline CI/CD completo para una API Node.js/Express: tests, análisis de seguridad (SAST y DAST), imagen Docker publicada en GitHub Container Registry, infraestructura con Terraform, despliegue en Kubernetes con autoescalado y monitoreo con Prometheus y Grafana.

> Las partes marcadas con **[verificar]** dependen de detalles del repo que conviene confirmar antes de entregar.

## Índice

1. [Arquitectura](#1-arquitectura)
2. [Estructura del repositorio](#2-estructura-del-repositorio)
3. [Requisitos](#3-requisitos)
4. [Ejecutar la app en local (sin Kubernetes)](#4-ejecutar-la-app-en-local-sin-kubernetes)
5. [Desplegar en Kubernetes local (minikube)](#5-desplegar-en-kubernetes-local-minikube)
6. [Monitoreo: Prometheus y Grafana](#6-monitoreo-prometheus-y-grafana)
7. [Infraestructura con Terraform (cluster kind)](#7-infraestructura-con-terraform-cluster-kind)
8. [Entorno de pruebas: pipeline de GitHub Actions](#8-entorno-de-pruebas-pipeline-de-github-actions)
9. [Evidencias](#9-evidencias)
10. [Problemas comunes](#10-problemas-comunes)
11. [Decisiones de diseño](#11-decisiones-de-diseño)

---

## 1. Arquitectura

```
 push a main
     │
     ├──► sast (CodeQL) ─────────┐
     └──► test (Jest+Supertest) ─┴─► verificar (docker build + push a ghcr.io:<sha>)
                                          │
                                          ▼
                                   dast (OWASP ZAP contra la imagen en :3000)
                                          │
                                          ▼
                                   deploy (Terraform crea cluster kind
                                           → kubectl apply → set image <sha>
                                           → rollout status)
```

| Componente | Tecnología |
|---|---|
| App | Node.js + Express (`/salud/pacientes`, `/error`, `/metrics`) |
| Tests | Jest + Supertest |
| Imagen | Dockerfile multi-stage, publicada en `ghcr.io/moyeta-tech/real-ci-cd-workflow:<sha>` |
| CI/CD | GitHub Actions (`.github/workflows/ci.yml`) |
| IaC | Terraform con providers `tehcyx/kind` y `kreuzwerker/docker` |
| Orquestación | Kubernetes: Deployment, Service, Ingress (nginx), HPA |
| Monitoreo | prom-client, kube-prometheus-stack (Helm), Grafana, PrometheusRule |
| Seguridad | CodeQL (SAST) y OWASP ZAP baseline (DAST) |

## 2. Estructura del repositorio

```
real-ci-cd-workflow/
├── .github/workflows/ci.yml     # pipeline: sast, test, verificar, dast, deploy
├── app/
│   ├── index.js                 # API + métricas
│   └── index.test.js            # tests
├── k8s/
│   ├── deployment.yaml          # 3 réplicas, requests/limits
│   ├── service.yaml             # pacientes-servicios (80 → 3000)
│   ├── ingress.yaml             # pacientes-ingress (nginx)
│   ├── hpa.yaml                 # pacientes-hpa (1 a 5 pods, 50% CPU)
│   ├── serviceMonitor.yaml      # monitoreo-pacientes
│   └── alertas.yaml             # PrometheusRule alertas-pacientes
├── terraform/
│   ├── main.tf, variables.tf, outputs.tf
│   └── modules/
│       ├── cluster/             # kind_cluster "pacientes-cluster"
│       └── network/             # docker_network "pacientes-network"
├── generar-trafico.sh           # genera tráfico para ver métricas
├── Dockerfile
└── package.json
```

## 3. Requisitos

| Herramienta | Para qué | Comprobar |
|---|---|---|
| Git | Clonar el repo | `git --version` |
| Node.js 20 o superior | Correr la app y los tests sin Docker | `node -v` |
| Docker | Construir y correr la imagen; base de kind y minikube | `docker version` |
| kubectl | Manejar el cluster | `kubectl version --client` |
| minikube | Cluster local | `minikube version` |
| Helm 3 | Instalar Prometheus y Grafana | `helm version` |
| Terraform 1.x | Crear el cluster kind | `terraform -version` |
| curl / bash | Probar la API y correr `generar-trafico.sh` (en Windows: Git Bash o WSL) | |

```bash
git clone https://github.com/moyeta-tech/real-ci-cd-workflow.git
cd real-ci-cd-workflow
```

## 4. Ejecutar la app en local (sin Kubernetes)

### Con Node

```bash
npm ci
npm test                 # corre Jest + Supertest
node app/index.js        # [verificar] o el script "start" de package.json
```

### Con Docker

```bash
docker build -t pacientes:local .
docker run -d --name pacientes -p 3000:3000 pacientes:local
```

### Probar

```bash
curl http://localhost:3000/salud/pacientes   # lista de pacientes (JSON)
curl -i http://localhost:3000/error          # responde 500 a propósito
curl http://localhost:3000/metrics           # métricas en formato Prometheus
```

Para usar la imagen ya publicada por el pipeline en vez de construirla:

```bash
docker run -d -p 3000:3000 ghcr.io/moyeta-tech/real-ci-cd-workflow:<sha-del-commit>
```

Los sha disponibles están en la página del paquete en GitHub (Packages del repo).

## 5. Desplegar en Kubernetes local (minikube)

### 5.1 Levantar el cluster

```bash
minikube start
minikube addons enable ingress          # controlador nginx para el Ingress
minikube addons enable metrics-server   # necesario para que el HPA lea CPU
```

### 5.2 Aplicar los manifiestos

```bash
kubectl apply -f k8s/deployment.yaml
kubectl apply -f k8s/service.yaml
kubectl apply -f k8s/ingress.yaml
kubectl apply -f k8s/hpa.yaml
```

El Deployment apunta a una imagen de ghcr.io. Para fijar una versión concreta:

```bash
kubectl set image deployment/pacientes \
  pacientes-stats=ghcr.io/moyeta-tech/real-ci-cd-workflow:<sha-del-commit>
kubectl rollout status deployment/pacientes --timeout=120s
```

### 5.3 Verificar

```bash
kubectl get pods -l app=pacientes      # 3 pods en Running
kubectl get svc pacientes-servicios
kubectl get ingress pacientes-ingress
kubectl get hpa                        # pacientes-hpa con TARGETS cpu: x%/50%
```

Acceso por port-forward:

```bash
kubectl port-forward svc/pacientes-servicios 3000:80
curl http://localhost:3000/salud/pacientes
```

Acceso por Ingress:

```bash
minikube tunnel            # en otra terminal (en Windows/Mac con driver docker)
curl http://localhost/salud/pacientes
# en Linux también sirve: curl http://$(minikube ip)/salud/pacientes
```

### 5.4 Probar el autoescalado (opcional)

```bash
kubectl get hpa -w                     # dejar mirando en una terminal
./generar-trafico.sh normal 300        # en otra, con el port-forward activo
```

Si la CPU supera el 50% del request, el HPA sube réplicas (máximo 5). Con poco tráfico baja hasta 1.

## 6. Monitoreo: Prometheus y Grafana

### 6.1 Instalar kube-prometheus-stack

```bash
helm repo add prometheus-community https://prometheus-community.github.io/helm-charts
helm repo update
helm install monitoreo prometheus-community/kube-prometheus-stack \
  -n monitoring --create-namespace
kubectl get pods -n monitoring         # esperar a que todo esté Running
```

### 6.2 Conectar la app y las alertas

```bash
kubectl apply -f k8s/serviceMonitor.yaml   # label release: monitoreo
kubectl apply -f k8s/alertas.yaml          # PrometheusRule alertas-pacientes
```

El label `release: monitoreo` es obligatorio en ambos: es lo que usa el operador para descubrirlos.

### 6.3 Prometheus

```bash
kubectl port-forward -n monitoring svc/monitoreo-kube-prometheus-prometheus 9090:9090
```

- http://localhost:9090/targets → `serviceMonitor/default/monitoreo-pacientes/0` con **3/3 up**.
- http://localhost:9090/alerts → grupo `sintomas-del-usuario` con `TasaDeErrorAlta` y `ServicioCaido`.

### 6.4 Grafana

```bash
kubectl port-forward -n monitoring svc/monitoreo-grafana 3001:80
# usuario: admin
kubectl get secret -n monitoring monitoreo-grafana \
  -o jsonpath="{.data.admin-password}" | base64 -d
```

1. Entrar a http://localhost:3001.
2. Dashboards → New → Import → subir `app-red.json` **[verificar ruta del archivo en el repo]**.
3. Elegir Prometheus como data source.

### 6.5 Generar tráfico y ver la alerta

Con `kubectl port-forward svc/pacientes-servicios 3000:80` activo:

```bash
./generar-trafico.sh              # tráfico sano, 60 s
./generar-trafico.sh errores 300  # 1 de cada 3 requests da 500
```

Con el modo `errores`, en unos minutos `TasaDeErrorAlta` pasa de **inactive** a **pending** y luego a **firing** en http://localhost:9090/alerts, y el panel ERRORS de Grafana sube.

## 7. Infraestructura con Terraform (cluster kind)

Terraform crea un cluster **kind** (`pacientes-cluster`) y una red Docker (`pacientes-network`). Es lo mismo que hace el pipeline en el job `deploy`, y se puede correr en local con Docker andando:

```bash
cd terraform
terraform init
terraform fmt -check      # el pipeline falla si algo no está formateado
terraform validate
terraform plan
terraform apply -auto-approve
terraform output network_name
```

kind deja el contexto configurado en kubectl:

```bash
kubectl cluster-info --context kind-pacientes-cluster
kubectl get nodes
```

Desde acá se pueden aplicar los manifiestos igual que en la sección 5.2. Para borrar todo:

```bash
terraform destroy -auto-approve
```

Variables (en `terraform/variables.tf`):

| Variable | Default | Descripción |
|---|---|---|
| `cluster_name` | `pacientes-cluster` | Nombre del cluster kind |
| `network_name` | `pacientes-network` | Nombre de la red Docker |

## 8. Entorno de pruebas: pipeline de GitHub Actions

El entorno de pruebas es efímero: en cada push a `main` (o pull request) el runner de GitHub crea un cluster kind, despliega la versión del commit y lo descarta al terminar.

| Job | Necesita | Qué hace |
|---|---|---|
| `sast` | | CodeQL sobre JavaScript; resultados en **Security → Code scanning** |
| `test` | | `npm ci` + Jest |
| `verificar` | test | Build y push de `ghcr.io/moyeta-tech/real-ci-cd-workflow:${{ github.sha }}` |
| `dast` | verificar | Corre la imagen en `:3000` y lanza `zaproxy/action-baseline@v0.14.0`; reporte en el artifact `zap_scan` |
| `deploy` | verificar, dast | `terraform fmt -check / init / apply`, `kubectl apply`, `kubectl set image` al sha, `kubectl rollout status` |

### Cómo replicarlo en un fork

1. Hacer fork del repo.
2. **Settings → Actions → General → Workflow permissions**: elegir *Read and write permissions*, para que `GITHUB_TOKEN` pueda publicar en ghcr.io.
3. Cambiar `moyeta-tech` por el usuario propio en `ci.yml` y `k8s/deployment.yaml`. El nombre de la imagen tiene que ir en minúsculas.
4. Hacer un push a `main`.
5. En **Actions** se ve el run con los 5 jobs. El reporte de ZAP se descarga desde **Artifacts** en el resumen del run.

No hacen falta secrets extra: solo se usa `GITHUB_TOKEN`, que GitHub provee automáticamente.

### Validar que funcionó

- Los 5 jobs en verde.
- En el log de `deploy`, `deployment "pacientes" successfully rolled out`.
- En **Packages**, una nueva versión de la imagen con el sha del commit.

## 9. Problemas comunes

| Síntoma | Causa / solución |
|---|---|
| `Invalid workflow file: Unexpected value 'run'` | Un step no puede tener `uses` y `run` a la vez: separarlos en dos steps. |
| `denied` al hacer push a ghcr.io | Falta *Read and write permissions* en Actions, o el nombre de la imagen no coincide con el usuario/repo (debe ir en minúsculas). |
| Targets en DOWN con `unsupported Content-Type text/html` | El pod corre una imagen vieja sin `/metrics` y Express devuelve la página 404 en HTML. Desplegar la imagen nueva (`kubectl set image`). |
| El ServiceMonitor o la PrometheusRule no aparecen | Les falta el label `release: monitoreo`, o a la regla le falta `metadata.name`. |
| HPA con `TARGETS <unknown>` | Falta `metrics-server` (`minikube addons enable metrics-server`) o el Deployment no tiene `resources.requests.cpu`. |
| `terraform fmt -check` falla (exit code 3) | Correr `terraform fmt` en `terraform/` y commitear. |
| `yaml: control characters are not allowed` | El archivo tiene caracteres invisibles (copiado de otro lado). Reescribir la línea o guardar en UTF-8 sin BOM. |

## 10. Decisiones de diseño

- **Imagen etiquetada por sha, no `latest`.** Cada despliegue es trazable a un commit y volver atrás es desplegar el sha anterior.
- **Cluster efímero en CI.** El cluster kind vive solo durante el job, así que no cuesta nada mientras no se usa.
- **Sin backend remoto de Terraform.** Como el cluster de CI se crea y se destruye en cada run, no hay estado persistente que compartir. En un entorno real se usaría un backend remoto con bloqueo (S3 con bloqueo, o HCP Terraform).
- **Puerto del API de kind sin fijar.** kind elige un puerto libre y lo escribe en el kubeconfig, lo que evita choques en el runner.
- **Sin alerta de latencia.** La alerta `LatenciaAlta` de la clase necesitaba una ruta artificial `/lento`, que no forma parte del servicio, así que se dejó afuera. Las alertas activas son `TasaDeErrorAlta` y `ServicioCaido`.

