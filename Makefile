DOCS_VOLUME="${PWD}:/docs"
PORT=8000


deps:
	@pip3 install -r requirements.txt

dockerbuild:
	@docker build --platform linux/arm64/v8 -t eukota.com/docs:latest .

serve:
	@docker run --rm=true \
		-p $(PORT):8000 \
		-v $(DOCS_VOLUME) \
		eukota.com/docs:latest

# 3D print calculator tests (node, no dependencies). Output also lands in logs/3d-test-latest.log
test:
	@mkdir -p logs && node --test tools/3d-print-tests/calc.test.js 2>&1 | tee logs/3d-test-latest.log | grep -E "^(not ok|ok)|^# (pass|fail)"

test-fast: test

# usage: make t K=labor
t:
	@node --test --test-name-pattern="$(K)" tools/3d-print-tests/calc.test.js

watch:
	@node --test --watch tools/3d-print-tests/calc.test.js
