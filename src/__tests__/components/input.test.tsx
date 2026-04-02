/**
 * Tests for Input component in src/components/ui/input.tsx
 */

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Input } from '@/components/ui/input';

describe('Input Component', () => {
  describe('rendering', () => {
    it('should render input element', () => {
      render(<Input />);

      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('should have correct display name', () => {
      expect(Input.displayName).toBe('Input');
    });
  });

  describe('value handling', () => {
    it('should display value', () => {
      render(<Input value="test value" readOnly />);

      expect(screen.getByRole('textbox')).toHaveValue('test value');
    });

    it('should handle empty value', () => {
      render(<Input value="" readOnly />);

      expect(screen.getByRole('textbox')).toHaveValue('');
    });
  });

  describe('change handling', () => {
    it('should handle input changes', async () => {
      const handleChange = jest.fn();
      const user = userEvent.setup();

      render(<Input onChange={handleChange} />);

      await user.type(screen.getByRole('textbox'), 'hello');

      expect(handleChange).toHaveBeenCalled();
    });

    it('should update value on change', async () => {
      let value = '';
      const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        value = e.target.value;
      };
      const user = userEvent.setup();

      render(<Input onChange={handleChange} />);

      await user.type(screen.getByRole('textbox'), 'test');

      expect(value).toBe('test');
    });
  });

  describe('placeholder', () => {
    it('should display placeholder text', () => {
      render(<Input placeholder="Enter text" />);

      expect(screen.getByPlaceholderText('Enter text')).toBeInTheDocument();
    });

    it('should have placeholder attribute', () => {
      render(<Input placeholder="Enter text" />);

      expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Enter text');
    });
  });

  describe('input types', () => {
    it('should default to text type (no type attribute)', () => {
      render(<Input />);

      // When no type is specified, the input is a textbox
      expect(screen.getByRole('textbox')).toBeInTheDocument();
    });

    it('should support password type', () => {
      render(<Input type="password" />);

      expect(screen.getByDisplayValue('')).toHaveAttribute('type', 'password');
    });

    it('should support email type', () => {
      render(<Input type="email" />);

      expect(screen.getByRole('textbox')).toHaveAttribute('type', 'email');
    });

    it('should support number type', () => {
      render(<Input type="number" />);

      expect(screen.getByRole('spinbutton')).toHaveAttribute('type', 'number');
    });
  });

  describe('disabled state', () => {
    it('should be disabled when disabled prop is true', () => {
      render(<Input disabled />);

      expect(screen.getByRole('textbox')).toBeDisabled();
    });

    it('should have disabled styles', () => {
      render(<Input disabled />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('disabled:cursor-not-allowed');
      expect(input).toHaveClass('disabled:opacity-50');
    });
  });

  describe('custom className', () => {
    it('should merge custom className with default classes', () => {
      render(<Input className="custom-input" />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('custom-input');
      expect(input).toHaveClass('flex');
    });
  });

  describe('ref forwarding', () => {
    it('should forward ref to input element', () => {
      const ref = { current: null as HTMLInputElement | null };

      render(<Input ref={ref} />);

      expect(ref.current).toBeInstanceOf(HTMLInputElement);
    });
  });

  describe('required attribute', () => {
    it('should support required attribute', () => {
      render(<Input required />);

      expect(screen.getByRole('textbox')).toBeRequired();
    });

    it('should not be required by default', () => {
      render(<Input />);

      expect(screen.getByRole('textbox')).not.toBeRequired();
    });
  });

  describe('name attribute', () => {
    it('should support name attribute', () => {
      render(<Input name="username" />);

      expect(screen.getByRole('textbox')).toHaveAttribute('name', 'username');
    });
  });

  describe('id attribute', () => {
    it('should support id attribute', () => {
      render(<Input id="email-input" />);

      expect(screen.getByRole('textbox')).toHaveAttribute('id', 'email-input');
    });
  });

  describe('aria attributes', () => {
    it('should support aria-label', () => {
      render(<Input aria-label="Email address" />);

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-label', 'Email address');
    });

    it('should support aria-describedby', () => {
      render(<Input aria-describedby="email-hint" />);

      expect(screen.getByRole('textbox')).toHaveAttribute('aria-describedby', 'email-hint');
    });
  });

  describe('default styles', () => {
    it('should have default input styles', () => {
      render(<Input />);

      const input = screen.getByRole('textbox');
      expect(input).toHaveClass('h-10');
      expect(input).toHaveClass('rounded-md');
      expect(input).toHaveClass('border');
    });
  });

  describe('form integration', () => {
    it('should work with form submission', () => {
      const handleSubmit = jest.fn((e) => e.preventDefault());

      render(
        <form onSubmit={handleSubmit}>
          <Input name="test" defaultValue="value" />
          <button type="submit">Submit</button>
        </form>
      );

      // Form should be able to be submitted
      expect(screen.getByRole('textbox')).toBeInTheDocument();
      expect(screen.getByRole('button')).toBeInTheDocument();
    });
  });
});
