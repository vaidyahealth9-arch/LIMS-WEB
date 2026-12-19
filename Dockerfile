# Stage 1: Build the application
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Stage 2: Serve the application from a lightweight server
FROM nginx:stable-alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
RUN ln -sf /dev/stdout /var/log/nginx/access.log && ln -sf /dev/stderr /var/log/nginx/error.log
EXPOSE 8080
CMD ["/bin/sh", "-c", "LIMS_API_UPSTREAM=\"${LIMS_API_UPSTREAM%/api/}\"; export LIMS_API_UPSTREAM; LIMS_API_HOST=\"${LIMS_API_UPSTREAM#https://}\"; LIMS_API_HOST=\"${LIMS_API_HOST#http://}\"; export LIMS_API_HOST; DNS_RESOLVER=\"${DNS_RESOLVER:-$(awk '/^nameserver/{print $2; exit}' /etc/resolv.conf)}\"; DNS_RESOLVER=\"${DNS_RESOLVER:-8.8.8.8}\"; export DNS_RESOLVER; envsubst '$$LIMS_API_UPSTREAM $$LIMS_API_HOST $$DNS_RESOLVER' < /etc/nginx/templates/default.conf.template > /etc/nginx/conf.d/default.conf && nginx -g 'daemon off;'"]
