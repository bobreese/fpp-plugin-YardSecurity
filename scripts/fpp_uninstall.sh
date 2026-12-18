#!/bin/bash
# fpp-plugin-YardSecurity uninstall script. Safe to run more than once.
# FPP before 10.4 runs this through sudo without FPPDIR set, so fall back to
# FPP's standard locations rather than leave files behind.
: "${FPPDIR:=/opt/fpp}"
export FPPDIR
[ -f "${FPPDIR}/scripts/common" ] && . "${FPPDIR}/scripts/common"
: "${MEDIADIR:=/home/fpp/media}"
: "${LOGDIR:=${MEDIADIR}/logs}"
PLUGIN_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Stop the daemon (it turns off any area it lit on the way out).
"${PLUGIN_DIR}/scripts/daemon.sh" stop > /dev/null 2>&1 || true

# FPP 10.4+ sets FPP_PLUGIN_REINSTALL to 1 on the uninstall half of a Reinstall
# and to 0 on a real Uninstall. FPP before 10.4 sets neither, and its Reinstall
# runs this same script, so an unset value cannot be told apart from a
# Reinstall: keep everything then, rather than wipe the settings on a Reinstall.
REMOVE_ALL=0
case "${FPP_PLUGIN_REINSTALL-unset}" in
    0) REMOVE_ALL=1 ;;
    unset)
        echo "FPP before 10.4 cannot say whether this is a Reinstall, so the Yard Security settings,"
        echo "passwords, log and built-in broker are kept. After a real uninstall, remove them by hand:"
        echo "  ${MEDIADIR}/config/plugin.fpp-plugin-YardSecurity.json"
        echo "  ${MEDIADIR}/plugindata/fpp-plugin-YardSecurity/"
        echo "  ${MEDIADIR}/upload/YardSecurity-*.csv (Record button files)"
        echo "  /etc/mosquitto/conf.d/fpp-plugin-YardSecurity.conf and /etc/mosquitto/fpp-plugin-YardSecurity.passwd"
        ;;
esac

if [ "${REMOVE_ALL}" = "1" ]; then
    # Undo the built-in broker if it was turned on, and put Mosquitto back
    # the way it was. (A Reinstall keeps it, along with the settings below.)
    if [ -f /etc/mosquitto/conf.d/fpp-plugin-YardSecurity.conf ]; then
        "${PLUGIN_DIR}/scripts/broker.sh" disable > /dev/null 2>&1 || true
    fi
    rm -f /etc/mosquitto/conf.d/fpp-plugin-YardSecurity.conf /etc/mosquitto/fpp-plugin-YardSecurity.passwd
fi

# Keep areas and passwords across a Reinstall, delete them on a real Uninstall.
if [ "${REMOVE_ALL}" = "1" ]; then
    rm -rf "${MEDIADIR}/plugindata/fpp-plugin-YardSecurity"
    rm -f "${MEDIADIR}/config/plugin.fpp-plugin-YardSecurity.json"
    # Record button files in FPP's upload folder.
    rm -f "${MEDIADIR}"/upload/YardSecurity-*.csv
    # The plugin's own log, including FPP's rotated copies.
    rm -f "${LOGDIR}"/plugin-fpp-plugin-YardSecurity.log*
fi
exit 0
