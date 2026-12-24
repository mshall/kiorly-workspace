# __ID__ runbook (skeleton)

## api-down
1. Check `GET /health` on the service host.
2. Read the latest deploy and its previous image tags (rollback uses the previous tags recorded by the deploy).
3. Roll back first, investigate second. No data repair without the product owner.
