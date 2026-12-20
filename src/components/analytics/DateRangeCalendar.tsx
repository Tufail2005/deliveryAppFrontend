import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import { Modal, Pressable, Text, TouchableOpacity, View } from "react-native";
import {
  DateRange,
  MAX_RANGE_DAYS,
  MONTHS,
  daysInRange,
  formatRangeLabel,
  keyToDate,
  toDateKey,
} from "../../utils/dateRange";
import PrimaryButton from "../PrimaryButton";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

interface DateRangeCalendarProps {
  initial: DateRange;
  onApply: (range: DateRange) => void;
  onClose: () => void;
}

// Mount only while open; state starts fresh from `initial` each time.
export default function DateRangeCalendar({
  initial,
  onApply,
  onClose,
}: DateRangeCalendarProps) {
  const today = toDateKey(new Date());
  const [month, setMonth] = useState(() => keyToDate(initial.to));
  const [start, setStart] = useState<string | null>(initial.from);
  const [end, setEnd] = useState<string | null>(initial.to);

  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (string | null)[] = [
    ...Array(firstWeekday).fill(null),
    ...Array.from({ length: daysInMonth }, (_, i) =>
      toDateKey(new Date(year, monthIndex, i + 1))
    ),
  ];
  const canGoNext = toDateKey(new Date(year, monthIndex + 1, 1)) <= today;

  const rangeEnd = end ?? start;
  const tooLong =
    !!start && !!rangeEnd && daysInRange({ from: start, to: rangeEnd }) > MAX_RANGE_DAYS;

  // First tap picks the start, second tap the end; tapping before the start moves the start.
  const onDayPress = (key: string) => {
    if (!start || end) {
      setStart(key);
      setEnd(null);
    } else if (key < start) {
      setStart(key);
    } else {
      setEnd(key);
    }
  };

  return (
    <Modal transparent animationType="slide" visible onRequestClose={onClose}>
      <View className="flex-1 justify-end" style={{ backgroundColor: "rgba(0,0,0,0.4)" }}>
        <View className="bg-white rounded-t-4xl p-6 pb-10">
          <View className="flex-row justify-between items-center mb-4">
            <Text className="text-xl font-bold text-text">Select dates</Text>
            <TouchableOpacity
              onPress={onClose}
              accessibilityLabel="Close"
              className="w-10 h-10 bg-gray-50 rounded-full items-center justify-center"
            >
              <Ionicons name="close" size={22} color="#0D0D0D" />
            </TouchableOpacity>
          </View>

          <View className="flex-row justify-between items-center mb-3">
            <TouchableOpacity
              onPress={() => setMonth(new Date(year, monthIndex - 1, 1))}
              accessibilityLabel="Previous month"
              className="w-10 h-10 items-center justify-center"
            >
              <Ionicons name="chevron-back" size={20} color="#0D0D0D" />
            </TouchableOpacity>
            <Text className="text-base font-bold text-text">
              {MONTHS[monthIndex]} {year}
            </Text>
            <TouchableOpacity
              onPress={() => setMonth(new Date(year, monthIndex + 1, 1))}
              disabled={!canGoNext}
              accessibilityLabel="Next month"
              className="w-10 h-10 items-center justify-center"
            >
              <Ionicons
                name="chevron-forward"
                size={20}
                color={canGoNext ? "#0D0D0D" : "#D1D5DB"}
              />
            </TouchableOpacity>
          </View>

          <View className="flex-row">
            {WEEKDAYS.map((day, i) => (
              <Text
                key={i}
                style={{ width: "14.2857%" }}
                className="text-center text-xs font-bold text-text-muted mb-2"
              >
                {day}
              </Text>
            ))}
          </View>

          <View className="flex-row flex-wrap">
            {cells.map((key, i) => {
              if (!key) return <View key={`blank-${i}`} style={{ width: "14.2857%" }} />;
              const disabled = key > today;
              const isEdge = key === start || key === rangeEnd;
              const inRange = !!start && !!rangeEnd && key > start && key < rangeEnd;
              return (
                <Pressable
                  key={key}
                  disabled={disabled}
                  onPress={() => onDayPress(key)}
                  accessibilityLabel={key}
                  style={{ width: "14.2857%" }}
                  className={`h-11 items-center justify-center ${inRange ? "bg-primary/15" : ""}`}
                >
                  <View
                    className="items-center justify-center"
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: 20,
                      backgroundColor: isEdge ? "#FF863B" : "transparent",
                    }}
                  >
                    <Text
                      className={`text-sm font-semibold ${
                        isEdge ? "text-text-white" : disabled ? "text-gray-300" : "text-text"
                      }`}
                    >
                      {Number(key.slice(8))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Text className="text-sm font-bold text-text-muted text-center mt-4 mb-4">
            {tooLong
              ? `Pick up to ${MAX_RANGE_DAYS} days`
              : start && rangeEnd
              ? formatRangeLabel({ from: start, to: rangeEnd })
              : "Pick a start date"}
          </Text>
          <PrimaryButton
            title="Apply"
            disabled={!start || !rangeEnd || tooLong}
            onPress={() => start && rangeEnd && onApply({ from: start, to: rangeEnd })}
          />
        </View>
      </View>
    </Modal>
  );
}
