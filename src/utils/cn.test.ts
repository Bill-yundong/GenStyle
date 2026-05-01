import { describe, it, expect } from 'vitest';
import { cn } from './cn';

describe('cn', () => {
  it('应该合并多个类名字符串', () => {
    const result = cn('class1', 'class2', 'class3');
    expect(result).toBe('class1 class2 class3');
  });

  it('应该忽略 undefined、null 和 false', () => {
    const result = cn('class1', undefined, 'class2', null, false, 'class3');
    expect(result).toBe('class1 class2 class3');
  });

  it('应该处理条件类名', () => {
    const isActive = true;
    const isDisabled = false;
    
    const result = cn(
      'base-class',
      isActive && 'active',
      isDisabled && 'disabled'
    );
    
    expect(result).toBe('base-class active');
  });

  it('应该合并对象中的条件类名', () => {
    const result = cn({ 'active': true, 'disabled': false, 'hidden': true });
    expect(result).toBe('active hidden');
  });

  it('应该合并数组中的类名', () => {
    const result = cn(['class1', 'class2'], 'class3');
    expect(result).toBe('class1 class2 class3');
  });

  it('应该处理嵌套数组', () => {
    const result = cn(['class1', ['class2', 'class3']]);
    expect(result).toBe('class1 class2 class3');
  });

  it('应该合并所有类型的输入', () => {
    const result = cn(
      'string-class',
      { 'conditional-true': true, 'conditional-false': false },
      ['array-class1', 'array-class2'],
      undefined,
      null
    );
    
    expect(result).toBe('string-class conditional-true array-class1 array-class2');
  });

  it('对空输入应该返回空字符串', () => {
    const result = cn();
    expect(result).toBe('');
  });

  it('对全假值输入应该返回空字符串', () => {
    const result = cn(undefined, null, false, '', {});
    expect(result).toBe('');
  });

  it('应该处理单个类名', () => {
    const result = cn('single-class');
    expect(result).toBe('single-class');
  });

  it('应该合并带空格的类名字符串', () => {
    const result = cn('class1 class2', 'class3 class4');
    expect(result).toBe('class1 class2 class3 class4');
  });

  it('应该正确处理 Tailwind 冲突类名', () => {
    const result = cn('bg-red-500', 'bg-blue-500');
    expect(result).toBe('bg-blue-500');
  });

  it('应该正确处理冲突的 padding 类', () => {
    const result = cn('p-4', 'p-2');
    expect(result).toBe('p-2');
  });

  it('应该合并非冲突的 Tailwind 类', () => {
    const result = cn('bg-red-500', 'text-white', 'rounded-lg');
    expect(result).toBe('bg-red-500 text-white rounded-lg');
  });
});
