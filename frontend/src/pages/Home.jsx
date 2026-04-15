import { Link } from 'react-router-dom';

const Home = () => {
  return (
    <div className="hero">
      <div className="hero-content">
        <h1>Premium Pizza<br/><span>Delivered Fast.</span></h1>
        <p>Experience the authentic taste of wood-fired pizzas made with the freshest ingredients, delivered straight to your door in minutes.</p>
        <Link to="/menu" className="btn-primary">
          Order Now
        </Link>
      </div>
      <div className="hero-image">
        <img 
          src="/hero_pizza.png" 
          alt="Delicious Premium Pizza" 
          className="hero-img-element"
        />
      </div>
    </div>
  );
};

export default Home;
