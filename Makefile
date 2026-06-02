.PHONY: deploy

deploy:
	npm run build
	scp -r dist/ root@8.140.17.32:/usr/share/nginx/poetry/
