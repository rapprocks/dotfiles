#!/usr/bin/env bash
export LC_NUMERIC=C
input=$(cat)

MODEL=$(echo "$input" | jq -r '.model.display_name')
DIR=$(echo "$input" | jq -r '.workspace.current_dir')
PCT=$(echo "$input" | jq -r '.context_window.used_percentage // 0' | cut -d. -f1)
# Subscription usage limits (empty until the first API response of a session)
FIVE_PCT=$(echo "$input" | jq -r '.rate_limits.five_hour.used_percentage // empty' | cut -d. -f1)
FIVE_RESET=$(echo "$input" | jq -r '.rate_limits.five_hour.resets_at // empty')
WEEK_PCT=$(echo "$input" | jq -r '.rate_limits.seven_day.used_percentage // empty' | cut -d. -f1)

CYAN='\033[36m'; GREEN='\033[32m'; YELLOW='\033[33m'; RED='\033[31m'; RESET='\033[0m'

# Color for a percentage: green < 70 <= yellow < 90 <= red
color_for() {
  if [ "$1" -ge 90 ]; then echo "$RED"
  elif [ "$1" -ge 70 ]; then echo "$YELLOW"
  else echo "$GREEN"; fi
}

BAR_COLOR=$(color_for "$PCT")
FILLED=$((PCT / 10)); EMPTY=$((10 - FILLED))
printf -v FILL "%${FILLED}s"; printf -v PAD "%${EMPTY}s"
BAR="${FILL// /█}${PAD// /░}"

BRANCH=""
git rev-parse --git-dir > /dev/null 2>&1 && BRANCH=" | 🌿 $(git branch --show-current 2>/dev/null)"

USAGE=""
if [ -n "$FIVE_PCT" ]; then
  USAGE=" | $(color_for "$FIVE_PCT")5h ${FIVE_PCT}%${RESET}"
  if [ -n "$FIVE_RESET" ]; then
    LEFT=$((FIVE_RESET - $(date +%s)))
    [ "$LEFT" -gt 0 ] && USAGE+=" ↻$((LEFT / 3600))h$(((LEFT % 3600) / 60))m"
  fi
  [ -n "$WEEK_PCT" ] && USAGE+=" · $(color_for "$WEEK_PCT")7d ${WEEK_PCT}%${RESET}"
fi

echo -e "${CYAN}[$MODEL]${RESET} 📁 ${DIR##*/}$BRANCH | ${BAR_COLOR}${BAR}${RESET} ${PCT}%${USAGE}"
