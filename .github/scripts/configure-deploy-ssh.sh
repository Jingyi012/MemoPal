#!/usr/bin/env bash
set -euo pipefail
umask 077
if [ -z "${VPS_HOST}" ] || [ -z "${VPS_USER}" ] || [ -z "${VPS_SSH_KEY}" ]; then
  echo "Missing one or more required VPS secrets: VPS_HOST, VPS_USER, VPS_SSH_KEY"
  exit 1
fi
if ! [[ "${VPS_PORT}" =~ ^[0-9]+$ ]] || [ "${VPS_PORT}" -lt 1 ] || [ "${VPS_PORT}" -gt 65535 ]; then
  echo "VPS_PORT must be a valid TCP port (default: 22)."
  exit 1
fi
mkdir -p ~/.ssh
printf '%s\n' "${VPS_SSH_KEY}" | tr -d '\r' > ~/.ssh/id_ed25519
chmod 600 ~/.ssh/id_ed25519
if ! ssh-keyscan -T 10 -p "${VPS_PORT}" -H "${VPS_HOST}" >> ~/.ssh/known_hosts 2>/tmp/ssh-keyscan.err; then
  echo "ssh-keyscan failed for host=${VPS_HOST} port=${VPS_PORT}"
  cat /tmp/ssh-keyscan.err || true
  exit 1
fi
