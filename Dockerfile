FROM nginx:alpine
COPY index.html style.css clinic-data.js app.js /usr/share/nginx/html/
COPY images/ /usr/share/nginx/html/images/
COPY staff/ /usr/share/nginx/html/staff/
EXPOSE 80
