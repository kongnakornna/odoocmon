import { registry } from "@web/core/registry";
import { dateRangeField } from "@web/views/fields/datetime/datetime_field";
import { useEffect, useState, onWillStart } from "@odoo/owl";
import { Field } from "@web/views/fields/field"
import { usePopover } from "@web/core/popover/popover_hook";
import { HourTimeSelectionPopover } from "./hour_time_selection_popover";

const { DateTime } = luxon;

function hoursMinutesToFloat(hours, minutes) {
    return parseInt(hours) + minutes / 60;
}

function floatToHoursMinutes(floatValue) {
    const hours = Math.floor(floatValue);
    const minutes = Math.round((floatValue - hours) * 60);
    return { hours: String(hours).padStart(2, "0"), minutes: String(minutes).padStart(2, "0") };
}


export class HrHolidaysDateRangeField extends dateRangeField.component {
    static template = "hr_holidays.HrHolidaysDateRangeField";

    static components = {
        Field,
    };

    static props = {
        ...dateRangeField.component.props,
        startPeriodField: { type: String, optional: true },
        endPeriodField: { type: String, optional: true },
        hourFromField: { optional: true },
        hourToField: { optional: true },
    };

    setup() {
        super.setup();
        this.leaveType = useState({
            request_unit: this.props.record.data.leave_type_request_unit,
        })
        this.popover = usePopover(HourTimeSelectionPopover, {
            onClose: this.onClose.bind(this),
        });

        this.timeValues = useState({
            hours: "00",
            minutes: "00",
            floatValue: 0,
        });

        onWillStart(() => {
            if (this.props.hourFromField) {
                const value = this.props.record.data[this.props.hourFromField] || 0;
                const { hours, minutes } = floatToHoursMinutes(value);

                this.timeValues.hours = hours;
                this.timeValues.minutes = minutes;
                this.timeValues.floatValue = value;
            }
        });

        useEffect(
            () => {
                this.leaveType.request_unit =
                    this.props.record.data.leave_type_request_unit;
            },
            () => [this.props.record.data.leave_type_request_unit]
        );
    }

    get startPeriod() {
        return this.props.record.data[this.props.startPeriodField];
    }

    get endPeriod() {
        return this.props.record.data[this.props.endPeriodField];
    }

    onChangeStartPeriod(ev) {
        this.props.record.update({
            [this.props.startPeriodField]: ev.target.value,
        });
    }

    onChangeEndPeriod(ev) {
        this.props.record.update({
            [this.props.endPeriodField]: ev.target.value,
        });
    }

    formattedValue(value) {
        const hours = Math.floor(value);
        const minutes = Math.round((value - hours) * 60);

        return DateTime
            .fromObject(
                { hour: hours, minute: minutes },
                { zone: 'default', numberingSystem: 'latn' }
            )
            .toLocaleString({
                hour: 'numeric',
                minute: '2-digit',
                hour12: true,
            });
        }

    onCharHoursClick(ev, fieldName) {
        this.activeHourField = fieldName;

        const value = this.props.record.data[fieldName] || 0;
        const { hours, minutes } = floatToHoursMinutes(value);
        // const formatted = this.formattedValue(value);

        this.timeValues.hours = hours;
        this.timeValues.minutes = minutes;
        this.timeValues.floatValue = value;

        this.popover.open(ev.target, {
            fieldName: fieldName,
            timeValues: this.timeValues,
            onTimeChange: this.onTimeChange.bind(this),
        });
        setTimeout(() => { ev.target.focus(); }, 0);
    }

    onTimeChange(newTimeValues) {
        this.timeValues.hours = newTimeValues.hours;
        this.timeValues.minutes = newTimeValues.minutes;
        this.timeValues.floatValue = parseInt(newTimeValues.hours) + newTimeValues.minutes / 60;
    }

    handleInputChange(ev) {
        this.popover.close();
        const inputValue = ev.target.value;
        const [hours, minutes] = inputValue.split(":").map(Number);
        if (!isNaN(hours) && !isNaN(minutes)) {
            this.timeValues.hours = String(hours).padStart(2, "0");
            this.timeValues.minutes = String(minutes).padStart(2, "0");
            this.timeValues.floatValue = hoursMinutesToFloat(hours, minutes);
        } else {
            const { hours, minutes } = floatToHoursMinutes(parseFloat(inputValue));
            this.timeValues.hours = hours;
            this.timeValues.minutes = minutes;
            this.timeValues.floatValue = parseFloat(inputValue);
        }
    }

    onClose() {
        this.props.record.update({
        [this.activeHourField]: this.timeValues.floatValue,
    });
    }
}

const START_PERIOD = "start_period_field";
const END_PERIOD = "end_period_field";
const HOUR_FROM = "hour_from_field";
const HOUR_TO = "hour_to_field";

export const hrHolidaysDateRangeField = {
    ...dateRangeField,
    component: HrHolidaysDateRangeField,
    supportedOptions: [
        ...dateRangeField.supportedOptions,
        { name: START_PERIOD, type: "field" },
        { name: END_PERIOD, type: "field" },
        { name: HOUR_FROM, type: "field" },
        { name: HOUR_TO, type: "field" },
    ],
    extractProps: ({ attrs, options, placeholder, type }, dynamicInfo) => {
        const base = dateRangeField.extractProps(
            { attrs, options, placeholder, type },
            dynamicInfo
        );

        return {
            ...base,
            startPeriodField: options[START_PERIOD],
            endPeriodField: options[END_PERIOD],
            hourFromField: options[HOUR_FROM],
            hourToField: options[HOUR_TO],
        };
    },
};

registry.category("fields").add("hr_holidays_daterange", hrHolidaysDateRangeField);
