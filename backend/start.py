"""Production entry point. Initialize an empty database without personal/demo data."""
import os
from drl.storage import initialize_storage


def main():
    import uvicorn
    initialize_storage()
    uvicorn.run('backend.main:app', host='0.0.0.0', port=int(os.environ.get('PORT', '8000')))


if __name__ == '__main__':
    main()
