# READ-ONLY host probe for the kx-test host status workflow (W306). Shipped by kx-test-host-status.sh as a base64 payload through SSM AWS-RunShellScript and run with bash.
# It only reads: docker ps / image ls / system df / info, df, and two files per release directory filtered to image tags. It writes nothing, pulls nothing, prunes nothing, stops nothing.
# Output is split into sections that start with "@@name". kx-test-host-status.mjs (assertReadOnlyPayload) refuses to ship any change to this file that adds a command outside its allowlist.
echo '@@containers'
docker ps -a --format '{{.Names}}|{{.Image}}|{{.Status}}' 2>&1 | head -60
echo '@@images'
docker image ls --digests --format '{{.Repository}}:{{.Tag}}|{{.Digest}}|{{.Size}}' 2>&1 | head -80
echo '@@disk-root'
df -Pk / | awk 'NR==2 {print $2 "|" $3 "|" $4 "|" $5}'
echo '@@disk-docker'
df -Pk "$(docker info --format '{{.DockerRootDir}}' 2>/dev/null || echo /)" | awk 'NR==2 {print $2 "|" $3 "|" $4 "|" $5}'
echo '@@docker-df'
docker system df --format '{{.Type}}|{{.Size}}|{{.Reclaimable}}' 2>&1 | head -10
for d in current last; do
  echo "@@release-$d-id"
  cat "/opt/kx/releases/$d/RELEASE_ID" 2>/dev/null || echo none
  echo "@@release-$d-env"
  grep -E '^[A-Z0-9_]+_TAG=|^KX_MARKETPLACE_SCALE=' "/opt/kx/releases/$d/release.env" 2>/dev/null || true
done
echo '@@end'
