/** @odoo-module */
/* global L */

import { Component, onMounted, onWillStart, onWillUnmount, useRef, useState } from "@odoo/owl";
import { loadCSS, loadJS } from "@web/core/assets";
import { browser } from "@web/core/browser/browser";
import { _t } from "@web/core/l10n/translation";
import { registry } from "@web/core/registry";
import { useService } from "@web/core/utils/hooks";
import { standardActionServiceProps } from "@web/webclient/actions/action_service";

const TILE_ROUTE = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

export class LocationPicker extends Component {
    static template = "hr_attendance_map.LocationPicker";
    static props = { ...standardActionServiceProps };

    setup() {
        this.orm = useService("orm");
        this.actionService = useService("action");
        this.notification = useService("notification");

        const {
            location_res_id: resId,
            location_latitude: lat,
            location_longitude: lng,
        } = this.props.action.context || {};

        this.mapRef = useRef("map");

        const hasInitialLocation = lat !== 0 && lng !== 0;

        this.state = useState({
            resId,
            locationSearch: "",
            selectedLocation: hasInitialLocation ? { lat, lng } : null,
            geoPermission: "prompt",
        });

        onWillStart(async () => {
            await Promise.all([
                loadJS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'),
                loadCSS('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'),
            ]);
            try {
                const geoPermission = await browser.navigator.permissions.query({ name: "geolocation" });
                this.state.geoPermission = geoPermission.state;
            } catch {
                this.state.geoPermission = "unsupported";
            }
        });
        onMounted(() => this.setupMap());
        onWillUnmount(() => this.teardownMap());
    }

    setupMap() {
        if (!this.mapRef.el) {
            return;
        }

        this.map = L.map(this.mapRef.el, {
            zoomControl: true,
            attributionControl: true,
        });
        L.tileLayer(TILE_ROUTE, {
            maxZoom: 19,
        }).addTo(this.map);

        this.map.on("click", (ev) => this.onMapClick(ev));
        if (this.state.selectedLocation) {
            const { lat, lng } = this.state.selectedLocation;
            this.map.setView([lat, lng], 15);
            this._placeMarker(this.state.selectedLocation);
        } else {
            this.useCurrentLocation();
        }
    }

    teardownMap() {
        if (this.map) {
            this.map.remove();
            this.map = undefined;
        }
        this.marker = undefined;
    }

    /**
     * @param {MouseEvent} ev
     */
    onMapClick(ev) {
        const { lat, lng } = ev.latlng;
        this._selectLocation(lat, lng);
    }

    /**
     * @param {number} lat
     * @param {number} lng
     */
    _selectLocation(lat, lng) {
        this.state.selectedLocation = { lat, lng };
        this._placeMarker(this.state.selectedLocation);
        if (this.map) {
            this.map.setView([lat, lng], 15);
        }
    }

    async _placeMarker({ lat, lng }) {
        if (!this.map) {
            return;
        }
        if (this.marker) {
            this.marker.setLatLng([lat, lng]);
        } else {
            this.marker = L.marker([lat, lng]).addTo(this.map);
        }
    }

    onLocationSearchInput(ev) {
        this.state.locationSearch = ev.target.value;
    }

    async onSearchLocation(ev) {
        ev.preventDefault();
        const query = (this.state.locationSearch || "").trim();
        if (!query) {
            return;
        }

        try {
            const result = await this.orm.call("base.geocoder", "geo_find", [query]);
            if (!result || result.length < 2) {
                throw new Error("not-found");
            }
            const [lat, lng] = result;
            this._selectLocation(lat, lng);
        } catch {
            this.notification.add(_t("No location found for your search."), { type: "warning" });
        }
    }

    async useCurrentLocation() {
        if (!navigator.geolocation) {
            this.notification.add(_t("Your browser does not support geolocation."), { type: "warning" });
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (position) => {
                const lat = position.coords.latitude;
                const lng = position.coords.longitude;
                this._selectLocation(lat, lng);
            },
            () => {
                this.notification.add(_t("Unable to retrieve your location."), { type: "danger" });
            }
        );
    }

    async onSaveLocation() {
        const payload = {
            ['workplace_latitude']: this.state.selectedLocation.lat,
            ['workplace_longitude']: this.state.selectedLocation.lng,
        };
        await this.orm.call("hr.work.location", "write", [[this.state.resId], payload]);
        this.actionService.doAction({ type: "ir.actions.act_window_close" });
    }

    onDiscardLocation() {
        this.actionService.doAction({ type: "ir.actions.act_window_close" });
    }
}

registry.category("actions").add("open_workplace_location_map", LocationPicker);
