ARG POSTGRES_VERSION=17.6

FROM postgres:${POSTGRES_VERSION}-alpine AS base


FROM base AS dev

# Entrypointは保持して、CMDで構成ファイルを指定
ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"]

FROM base AS prod
# COPY ./docker/postgres/init.sql /docker-entrypoint-initdb.d/
# COPY ${CONF_FILE_PATH} /etc/postgresql/postgresql.conf

# Entrypointは保持して、CMDで構成ファイルを指定
CMD ["postgres", "-c", "config_file=/etc/postgresql/postgresql.conf"]
