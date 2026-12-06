#!/bin/bash
# Mo phan mem Ghi toa Chi Thanh tren macOS
DIR="$(cd "$(dirname "$0")" && pwd)"
F="$DIR/Ghi-toa-Chi-Thanh.html"
if [ -d "/Applications/Google Chrome.app" ]; then
  open -na "Google Chrome" --args --app="file://$F"
elif [ -d "/Applications/Microsoft Edge.app" ]; then
  open -na "Microsoft Edge" --args --app="file://$F"
else
  open -a Safari "$F"
fi