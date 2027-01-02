#!/bin/bash
# Runs every browser suite in order against a running demo stack (fresh database).
#   E2E_BASE (web, default http://localhost:3000)  E2E_API (default http://localhost:8081/api)
#   API_LOG  (the API's log file, for the email/SMS checks)  E2E_OUT (screenshots, default e2e-output)
cd "$(dirname "$0")"
failed=0
for suite in rentals stays explore e2e payouts payments launch design world directions app agencies; do
  echo "=== $suite"
  out=$(node "$suite.js" 2>&1); code=$?
  echo "$out" | grep -E "^(PASS|FAIL)|ALL OK|SOME FAILED|Error" | grep -v "^PASS" || true
  echo "$out" | grep -c "^PASS" | sed 's/^/passed checks: /'
  if [ $code -ne 0 ] || ! echo "$out" | grep -q "ALL OK"; then failed=1; echo "$out" | tail -20; fi
done
[ $failed -eq 0 ] && echo "ALL SUITES OK" || { echo "SOME SUITES FAILED"; exit 1; }
