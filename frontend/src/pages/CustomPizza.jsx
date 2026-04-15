import { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';

const CustomPizza = () => {
  const { addToCart } = useContext(AppContext);
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [selections, setSelections] = useState({
    base: '',
    point: '', // Placeholder for potentially missing fields if any, but focus on the rest
    sauce: '',
    cheese: '',
    veggies: [],
    meats: []
  });

  const options = {
    bases: ['Thin Crust', 'Hand Tossed', 'Cheese Burst', 'Pan Pizza', 'Gluten Free'],
    sauces: ['Classic Tomato', 'Spicy Marinara', 'BBQ Sauce', 'Creamy Alfredo', 'Pesto'],
    cheeses: ['Mozzarella', 'Cheddar', 'Parmesan', 'Feta', 'Vegan Cheese'],
    veggies: ['Onions', 'Capsicum', 'Mushrooms', 'Olives', 'Jalapenos', 'Sweet Corn', 'Paneer', 'Spinach', 'Pineapple', 'Red Paprika'],
    meats: ['Pepperoni', 'Grilled Chicken', 'Bacon bits']
  };

  const handleNext = () => setStep(step + 1);
  const handleBack = () => setStep(step - 1);

  const toggleVeggie = (veggie) => {
    setSelections(prev => ({
      ...prev,
      veggies: prev.veggies.includes(veggie) ? prev.veggies.filter(v => v !== veggie) : [...prev.veggies, veggie]
    }));
  };

  const toggleMeat = (meat) => {
    setSelections(prev => ({
      ...prev,
      meats: prev.meats.includes(meat) ? prev.meats.filter(m => m !== meat) : [...prev.meats, meat]
    }));
  };

  const getExtraPrice = (field, opt) => {
    if (field === 'base') {
      if (opt === 'Cheese Burst') return 80;
      if (opt === 'Gluten Free') return 50;
    }
    if (field === 'sauce') {
      if (opt === 'Pesto' || opt === 'Creamy Alfredo') return 40;
      if (opt === 'BBQ Sauce') return 30;
    }
    if (field === 'cheese') {
      if (opt === 'Vegan Cheese') return 50;
      if (opt === 'Feta') return 40;
      if (opt === 'Parmesan') return 30;
    }
    if (field === 'veggies') return 50;
    if (field === 'meats') return 80;
    return 0;
  };

  const calculatePrice = () => {
    let price = 100; // Base Price
    price += getExtraPrice('base', selections.base);
    price += getExtraPrice('sauce', selections.sauce);
    price += getExtraPrice('cheese', selections.cheese);
    price += selections.veggies.length * 50;
    price += selections.meats.length * 80;
    return price;
  };

  const handleAddToCart = () => {
    const customPizza = {
      _id: 'custom-' + Date.now(),
      name: 'Custom Pizza',
      price: calculatePrice(),
      imageUrl: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
      description: `Bespoke pizza with ${selections.base}, ${selections.sauce}, and ${selections.cheese}.`,
      customization: selections
    };
    addToCart(customPizza);
    navigate('/cart');
  };

  const isStepComplete = () => {
    if (step === 1) return selections.base !== '';
    if (step === 2) return selections.sauce !== '';
    if (step === 3) return selections.cheese !== '';
    return true; // Veggies are optional
  };

  const renderStep = () => {
    let currentOptions = [];
    let field = '';
    
    if (step === 1) { currentOptions = options.bases; field = 'base'; }
    else if (step === 2) { currentOptions = options.sauces; field = 'sauce'; }
    else if (step === 3) { currentOptions = options.cheeses; field = 'cheese'; }
    else if (step === 4) { currentOptions = options.veggies; field = 'veggies'; }
    else if (step === 5) { currentOptions = options.meats; field = 'meats'; }

    return (
      <div className="choice-grid">
        {currentOptions.map(opt => {
          const extraPrice = getExtraPrice(field, opt);
          const isSelected = (field === 'veggies' || field === 'meats')
            ? selections[field].includes(opt) 
            : selections[field] === opt;

          return (
            <div 
              key={opt} 
              className={`choice-card ${isSelected ? 'active' : ''}`}
              onClick={() => {
                if (field === 'veggies') toggleVeggie(opt);
                else if (field === 'meats') toggleMeat(opt);
                else setSelections({...selections, [field]: opt});
              }}
            >
              <div className="choice-icon">
                {step === 1 ? '🍕' : step === 2 ? '🥫' : step === 3 ? '🧀' : step === 4 ? '🌿' : '🍗'}
              </div>
              <h3>{opt}</h3>
              {extraPrice > 0 && (
                <div className="veggie-badge">
                  {isSelected ? 'Selected' : `+ ₹${extraPrice}`}
                </div>
              )}
              {extraPrice === 0 && isSelected && (
                <div className="veggie-badge">Selected</div>
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="container custom-pizza-builder">
      <header className="builder-header">
        <h1>Craft Your Pizza</h1>
        <p>Step {step} of 5: {step === 1 ? 'Choose your base' : step === 2 ? 'Pick your sauce' : step === 3 ? 'Select cheese' : step === 4 ? 'Add veggies' : 'Select meats'}</p>
        
        <div className="builder-stepper">
          {[1,2,3,4,5].map(s => (
            <div key={s} className={`step-dot ${step >= s ? 'active' : ''}`}>
              {step > s ? '✓' : s}
            </div>
          ))}
        </div>
      </header>

      <main className="builder-body">
        {renderStep()}
      </main>

      <footer className="builder-footer">
        <div className="builder-summary">
          <div className="summary-details">
             {selections.base && <span>{selections.base}</span>}
             {selections.sauce && <span> • {selections.sauce}</span>}
             {selections.cheese && <span> • {selections.cheese}</span>}
             {selections.veggies.length > 0 && <span> • {selections.veggies.length} Veggies</span>}
             {selections.meats.length > 0 && <span> • {selections.meats.length} Meat Toppings</span>}
          </div>
          <div className="builder-price">
            Total: <span>₹{calculatePrice().toFixed(2)}</span>
          </div>
        </div>
        
        <div className="builder-nav">
          {step > 1 && <button className="btn-secondary" onClick={handleBack}>Back</button>}
          {step < 5 ? (
            <button className="btn-primary" onClick={handleNext} disabled={!isStepComplete()}>
              Next: {step === 1 ? 'Sauce' : step === 2 ? 'Cheese' : step === 3 ? 'Veggies' : 'Meats'}
            </button>
          ) : (
            <button className="btn-primary" onClick={handleAddToCart}>
              Complete & Add to Cart
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};

export default CustomPizza;
