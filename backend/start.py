"""Production entry point. Initialize an empty database without personal/demo data."""
import os
from drl import auth, config, database


def main():
    import uvicorn
    config.DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    database.init_db()
    auth.init_auth()
    uvicorn.run('backend.main:app', host='0.0.0.0', port=int(os.environ.get('PORT', '8000')))


if __name__ == '__main__':
    main()
