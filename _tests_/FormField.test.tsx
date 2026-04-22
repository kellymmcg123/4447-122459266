import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import FormField from '../components/FormField';

describe('FormField', () => {
  it('renders the label text', () => {
    const { getByText } = render(
      <FormField
        label="Trip name"
        placeholder="Enter name"
        value=""
        onChangeText={() => {}}
      />
    );
    expect(getByText('Trip name')).toBeTruthy();
  });

  it('renders the placeholder text', () => {
    const { getByPlaceholderText } = render(
      <FormField
        label="Trip name"
        placeholder="Enter name"
        value=""
        onChangeText={() => {}}
      />
    );
    expect(getByPlaceholderText('Enter name')).toBeTruthy();
  });

  it('displays the current value', () => {
    const { getByDisplayValue } = render(
      <FormField
        label="Trip name"
        placeholder="Enter name"
        value="Rome Holiday"
        onChangeText={() => {}}
      />
    );
    expect(getByDisplayValue('Rome Holiday')).toBeTruthy();
  });

  it('calls onChangeText when user types', () => {
    const mockFn = jest.fn();
    const { getByPlaceholderText } = render(
      <FormField
        label="Trip name"
        placeholder="Enter name"
        value=""
        onChangeText={mockFn}
      />
    );
    fireEvent.changeText(getByPlaceholderText('Enter name'), 'Paris Trip');
    expect(mockFn).toHaveBeenCalledTimes(1);
    expect(mockFn).toHaveBeenCalledWith('Paris Trip');
  });

  it('uses label as testID when no testID prop provided', () => {
    const { getByTestId } = render(
      <FormField
        label="Trip name"
        placeholder="Enter name"
        value=""
        onChangeText={() => {}}
      />
    );
    expect(getByTestId('Trip name')).toBeTruthy();
  });

  it('uses provided testID when given', () => {
    const { getByTestId } = render(
      <FormField
        label="Trip name"
        placeholder="Enter name"
        value=""
        onChangeText={() => {}}
        testID="trip-name-input"
      />
    );
    expect(getByTestId('trip-name-input')).toBeTruthy();
  });
});
