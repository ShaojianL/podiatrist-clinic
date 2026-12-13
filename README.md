# Podiatrist clinic

A simple clinic website with an admin page for editing its information.

## Run with Docker

Set a strong admin password and start the application:

```sh
export ADMIN_PASSWORD='choose-a-strong-password'
docker compose up --build -d
```

Visit [localhost:3000](http://localhost:3000) for the front page and
[localhost:3000/admin](http://localhost:3000/admin) to edit it. Sign in with
username `admin` and the password you set above. Replace the sample information
with your clinic's details before publishing.

Changes are stored in the `clinic-data` Docker volume and survive container
restarts and rebuilds. Back up this volume to preserve your information. Stop
the application with `docker compose down` (adding `-v` deletes the saved data).
The admin password is required at startup; change it by updating the environment
and recreating the container.

HTTP Basic authentication does not encrypt credentials. For public deployment,
place the app behind an HTTPS reverse proxy and restrict access to `/admin`.
Keep the password private and do not commit it to the repository.

## Local development

With Node.js 20 or newer, run `ADMIN_PASSWORD='your-password' npm start`.
The app listens on port 3000 by default; `PORT` and `DATA_DIR` can override the
port and storage directory. Run the tests with `npm test`.
