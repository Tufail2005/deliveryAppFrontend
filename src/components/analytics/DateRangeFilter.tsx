import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Text, TouchableOpacity, View } from "react-native";
import {
  DateRange,
  PRESETS,
  formatRangeLabel,
  presetRange,
} from "../../utils/dateRange";
import DateRangeCalendar from "./DateRangeCalendar";

interface DateRangeFilterProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

export default function DateRangeFilter({ value, onChange }: DateRangeFilterProps) {
  const [calendarOpen, setCalendarOpen] = useState(false);

  const activePreset = PRESETS.find((p) => {
    const range = presetRange(p.key);
    return range.from === value.from && range.to === value.to;
  })?.key;

  return (
    <View>
      <View className="flex-row items-center gap-2">
        <View className="flex-1 flex-row bg-white rounded-2xl p-1 border border-gray-100">
          {PRESETS.map((p) => {
            const active = activePreset === p.key;
            return (
              <TouchableOpacity
                key={p.key}
                onPress={() => onChange(presetRange(p.key))}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={`flex-1 py-2.5 rounded-xl items-center ${active ? "bg-text" : ""}`}
              >
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  className={`text-[13px] font-bold ${active ? "text-text-white" : "text-text-muted"}`}
                >
                  {p.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
        <TouchableOpacity
          onPress={() => setCalendarOpen(true)}
          accessibilityLabel="Pick custom dates"
          className={`w-12 h-12 rounded-2xl items-center justify-center border ${
            activePreset ? "bg-white border-gray-100" : "bg-text border-text"
          }`}
        >
          <Ionicons
            name="calendar-outline"
            size={20}
            color={activePreset ? "#0D0D0D" : "#FFFFFF"}
          />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => setCalendarOpen(true)}
        className="flex-row items-center mt-3 self-start"
      >
        <Text className="text-sm font-semibold text-text-muted">
          {formatRangeLabel(value)}
        </Text>
        <Ionicons name="chevron-down" size={14} color="#3E444E" style={{ marginLeft: 4 }} />
      </TouchableOpacity>

      {calendarOpen && (
        <DateRangeCalendar
          initial={value}
          onClose={() => setCalendarOpen(false)}
          onApply={(range) => {
            setCalendarOpen(false);
            onChange(range);
          }}
        />
      )}
    </View>
  );
}
