import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { PlateCalculatorModal } from './PlateCalculatorModal';

describe('PlateCalculatorModal', () => {
  it('shows exact IPF plates per side when typing 100kg and updates when tapping plates', () => {
    render(<PlateCalculatorModal open onClose={() => {}} unit="kg" initialWeight={100} />);

    expect(screen.getByText('1 × 25 kg / bên')).toBeInTheDocument();
    expect(screen.getByText('1 × 15 kg / bên')).toBeInTheDocument();

    // Switch to tap mode by clicking +20 plate
    fireEvent.click(screen.getByRole('button', { name: /\+20/ }));
    expect(screen.getByText('60 kg')).toBeInTheDocument();
  });
});
